#!/usr/bin/env node
/*
 * Kiểm tra bản dịch của Raccoon Piece.
 *
 *   node tools/lang.js [--lang <thư mục .lang>] [--strict] [đường dẫn cần quét ...]
 *
 * Quét các file .html / .js tìm chỗ _(0xb12, "ghi chú") (cả RC._(0xb12, '...')), rồi so với
 * từng file <mã>.lang trong thư mục ngôn ngữ (mặc định lang/):
 *   - mã còn thiếu bản dịch ở từng ngôn ngữ
 *   - mã có trong file .lang nhưng không còn dùng
 *   - mã trùng trong 1 file .lang, dòng sai cú pháp
 *   - cùng 1 mã nhưng ghi chú khác nhau ở các chỗ dùng (dễ là đặt trùng mã)
 * --strict: thoát với mã 1 nếu còn thiếu bản dịch hoặc có lỗi (dùng cho CI).
 * Không cần cài thêm gì, chỉ cần Node.js.
 */
'use strict'

const fs = require('fs')
const path = require('path')

const args = process.argv.slice(2)
let langDir = 'lang'
let strict = false
const roots = []
for (let i = 0; i < args.length; i++) {
	if (args[i] === '--lang') langDir = args[++i]
	else if (args[i] === '--strict') strict = true
	else roots.push(args[i])
}
if (!roots.length) roots.push('.')

const SKIP = new Set(['node_modules', '.git', 'releases'])
const MARK = /_\(\s*(0x[0-9a-fA-F]+)\s*(?:,\s*(?:"([^"]*)"|'([^']*)'))?\s*\)/g

/** Chuẩn hoá mã giống thư viện: '0xB12', '0x0b12' -> '0xb12'. */
function normalizeId(id) {
	return id.trim().toLowerCase().replace(/^0x0+(?=[0-9a-f])/, '0x')
}

/** Liệt kê file .html / .js cần quét. */
function walk(target, out) {
	if (!fs.existsSync(target)) {
		console.error('không thấy ' + target)
		process.exitCode = 1
		return out
	}
	const stat = fs.statSync(target)
	if (stat.isFile()) {
		if (/\.(html?|js|mjs)$/i.test(target) && !/raccoon-piece(\.d)?\.[jt]s$/.test(target)) out.push(target)
		return out
	}
	fs.readdirSync(target).forEach(function (name) {
		if (SKIP.has(name) || name.startsWith('.')) return
		walk(path.join(target, name), out)
	})
	return out
}

// 1. chỗ dùng trong mã nguồn: mã -> [{ file, line, note }]
const used = new Map()
roots.forEach(function (root) {
	walk(root, []).forEach(function (file) {
		const text = fs.readFileSync(file, 'utf8')
		let m
		MARK.lastIndex = 0
		while ((m = MARK.exec(text))) {
			const id = normalizeId(m[1])
			const note = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : ''
			const line = text.slice(0, m.index).split('\n').length
			if (!used.has(id)) used.set(id, [])
			used.get(id).push({ file: file, line: line, note: note })
		}
	})
})

// 2. các file .lang
if (!fs.existsSync(langDir)) {
	console.error('không thấy thư mục ngôn ngữ ' + langDir + ' (dùng --lang <thư mục>)')
	process.exit(1)
}
const langs = fs
	.readdirSync(langDir)
	.filter(function (f) {
		return /\.lang$/.test(f)
	})
	.sort()

let problems = 0
const where = (u) => u.file + ':' + u.line

console.log('🦝 Raccoon Piece: kiểm tra bản dịch')
console.log('   ' + used.size + ' mã được dùng, ' + langs.length + ' ngôn ngữ trong ' + langDir + '/\n')

// mã dùng với ghi chú khác nhau
used.forEach(function (list, id) {
	const notes = Array.from(new Set(list.map((u) => u.note).filter(Boolean)))
	if (notes.length > 1) {
		problems++
		console.log('⚠ ' + id + ' được dùng với ' + notes.length + ' ghi chú khác nhau, có thể đặt trùng mã:')
		list.forEach((u) => console.log('    ' + where(u) + '  "' + u.note + '"'))
	}
})

langs.forEach(function (file) {
	const code = file.replace(/\.lang$/, '')
	const dict = new Map()
	const bad = []
	const dup = []
	fs.readFileSync(path.join(langDir, file), 'utf8')
		.split(/\r?\n/)
		.forEach(function (line, i) {
			if (!line.trim() || /^\s*#/.test(line)) return
			const m = /^\s*(0x[0-9a-f]+)\s*=\s?(.*)$/i.exec(line)
			if (!m) return bad.push(i + 1)
			const id = normalizeId(m[1])
			if (dict.has(id)) dup.push(id + ' (dòng ' + (i + 1) + ')')
			dict.set(id, m[2].trim())
		})
	const missing = Array.from(used.keys()).filter((id) => !dict.has(id)).sort()
	const unused = Array.from(dict.keys()).filter((id) => !used.has(id)).sort()

	console.log((missing.length || bad.length || dup.length ? '✗ ' : '✓ ') + code + ': ' + dict.size + ' bản dịch')
	missing.forEach(function (id) {
		const u = used.get(id)[0]
		console.log('    thiếu  ' + id + '  "' + u.note + '"  (' + where(u) + ')')
	})
	unused.forEach((id) => console.log('    thừa   ' + id + '  không còn dùng'))
	dup.forEach((d) => console.log('    trùng  ' + d))
	bad.forEach((n) => console.log('    sai    dòng ' + n + ' (cần dạng: 0xb12 = bản dịch)'))
	problems += missing.length + bad.length + dup.length
})

console.log(problems ? '\n' + problems + ' việc cần xử lý' : '\nmọi ngôn ngữ đã đủ bản dịch')
if (strict && problems) process.exitCode = 1
