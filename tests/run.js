#!/usr/bin/env node
/*
 * Chạy bộ test trong Chrome headless, không cần cài thêm gói nào.
 *   node tests/run.js
 * Đặt biến môi trường CHROME_PATH nếu không tự tìm được Chrome.
 */
'use strict'

const http = require('http')
const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { spawnSync } = require('child_process')

const ROOT = path.resolve(__dirname, '..')
const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8'
}

/** Tìm Chrome / Chromium trên máy. */
function findChrome() {
	const candidates = [
		process.env.CHROME_PATH,
		'C:/Program Files/Google/Chrome/Application/chrome.exe',
		'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
		'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
		'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
		'google-chrome',
		'google-chrome-stable',
		'chromium',
		'chromium-browser'
	].filter(Boolean)
	for (const c of candidates) {
		if (c.includes('/') && fs.existsSync(c)) return c
		if (!c.includes('/') && spawnSync(c, ['--version']).status === 0) return c
	}
	return null
}

/** Web server tĩnh tí hon; file có chữ "slow" được trả chậm để thử thứ tự chèn. */
function serve() {
	return new Promise((resolve) => {
		const server = http.createServer((req, res) => {
			const url = decodeURIComponent(req.url.split('?')[0])
			const file = path.join(ROOT, url)
			if (!file.startsWith(ROOT)) {
				res.writeHead(403)
				return res.end()
			}
			setTimeout(
				() =>
					fs.readFile(file, (err, data) => {
						if (err) {
							res.writeHead(404)
							return res.end('404')
						}
						res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'text/plain' })
						res.end(data)
					}),
				file.includes('slow') ? 300 : 0
			)
		})
		server.listen(0, '127.0.0.1', () => resolve(server))
	})
}

/**
 * Kiểm tra các bản đã phát hành: file còn nguyên (đúng mã sha384), và nếu phiên bản
 * hiện tại đã phát hành thì file gốc phải giống hệt bản trong releases/.
 * @returns {string[]} danh sách lỗi
 */
function checkReleases() {
	const errors = []
	const listFile = path.join(ROOT, 'releases', 'versions.json')
	if (!fs.existsSync(listFile)) return errors
	const list = JSON.parse(fs.readFileSync(listFile, 'utf8'))
	for (const v of list.versions) {
		const file = path.join(ROOT, 'releases', v.version, 'raccoon-piece.js')
		if (!fs.existsSync(file)) {
			errors.push('thiếu file releases/' + v.version + '/raccoon-piece.js')
			continue
		}
		const sha = 'sha384-' + crypto.createHash('sha384').update(fs.readFileSync(file)).digest('base64')
		if (sha !== v.sha384) errors.push('releases/' + v.version + '/raccoon-piece.js đã bị sửa (sai sha384)')
	}
	const lib = fs.readFileSync(path.join(ROOT, 'raccoon-piece.js'))
	const version = (lib.toString().match(/const VERSION = '([^']+)'/) || [])[1]
	const released = path.join(ROOT, 'releases', String(version), 'raccoon-piece.js')
	if (list.versions.some((v) => v.version === version) && !lib.equals(fs.readFileSync(released))) {
		errors.push('raccoon-piece.js khác bản v' + version + ' đã phát hành; hãy tăng VERSION')
	}
	return errors
}

async function main() {
	const releaseErrors = checkReleases()
	releaseErrors.forEach((e) => console.log('  ✗ phát hành: ' + e))
	if (!releaseErrors.length) console.log('  ✓ phát hành: các bản trong releases/ còn nguyên vẹn')

	const chrome = findChrome()
	if (!chrome) {
		console.error('Không tìm thấy Chrome. Đặt biến CHROME_PATH trỏ tới Chrome / Chromium.')
		process.exit(2)
	}
	const server = await serve()
	const url = 'http://127.0.0.1:' + server.address().port + '/tests/test.html'
	const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rc-test-'))
	const args = [
		'--headless=new',
		'--disable-gpu',
		'--user-data-dir=' + profile,
		'--virtual-time-budget=20000',
		'--dump-dom',
		url
	]
	if (process.platform === 'linux') args.unshift('--no-sandbox')

	const { spawn } = require('child_process')
	const child = spawn(chrome, args)
	let dom = ''
	child.stdout.on('data', (chunk) => (dom += chunk))
	await new Promise((resolve) => child.on('close', resolve))
	server.close()

	const match = dom.match(/<pre id="result" hidden="">([\s\S]*?)<\/pre>/)
	if (!match) {
		console.error('Không đọc được kết quả test từ Chrome.')
		process.exit(1)
	}
	const text = match[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
	const report = JSON.parse(text)
	for (const r of report.results) {
		console.log((r.ok ? '  ✓ ' : '  ✗ ') + r.name + (r.error ? '\n      ' + r.error : ''))
	}
	console.log('\n' + report.passed + ' đạt, ' + report.failed + ' lỗi')
	process.exit(report.failed || releaseErrors.length ? 1 : 0)
}

main()
