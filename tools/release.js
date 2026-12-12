#!/usr/bin/env node
/*
 * Đóng gói phiên bản hiện tại của raccoon-piece.js vào releases/<phiên bản>/.
 *
 *   1. sửa VERSION trong raccoon-piece.js, thêm mục "## x.y.z" vào CHANGELOG.md
 *   2. npm run release
 *   3. commit, push, rồi chạy lệnh gh release được in ra ở cuối
 *
 * File đã phát hành không bao giờ bị sửa, nên link nhúng theo phiên bản luôn cố định.
 */
'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const ROOT = path.resolve(__dirname, '..')
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')
const fail = (message) => {
	console.error('✗ ' + message)
	process.exit(1)
}

const pkg = JSON.parse(read('package.json'))
const lib = fs.readFileSync(path.join(ROOT, 'raccoon-piece.js'))
const version = (lib.toString().match(/const VERSION = '([^']+)'/) || [])[1]
if (!version) fail('không tìm thấy VERSION trong raccoon-piece.js')

const dir = path.join(ROOT, 'releases', version)
if (fs.existsSync(dir)) fail('phiên bản ' + version + ' đã phát hành; hãy tăng VERSION trước')

// ghi chú lấy từ mục "## <phiên bản>" trong CHANGELOG.md
const changelog = read('CHANGELOG.md')
const start = changelog.indexOf('\n## ' + version + '\n')
if (start < 0) fail('thêm mục "## ' + version + '" vào CHANGELOG.md trước')
const section = changelog.slice(start + 1).split(/\n## /)[0]
const notes = section
	.split('\n')
	.filter((line) => line.startsWith('- '))
	.map((line) => line.slice(2).replace(/[`*]/g, ''))
if (!notes.length) fail('mục "## ' + version + '" trong CHANGELOG.md chưa có dòng nào')

const sha384 = 'sha384-' + crypto.createHash('sha384').update(lib).digest('base64')
const url = pkg.homepage + 'releases/' + version + '/raccoon-piece.js'
const embed = '<script src="' + url + '" integrity="' + sha384 + '" crossorigin="anonymous"></script>'
const date = new Date().toISOString().slice(0, 10)

fs.mkdirSync(dir, { recursive: true })
fs.writeFileSync(path.join(dir, 'raccoon-piece.js'), lib)
fs.copyFileSync(path.join(ROOT, 'raccoon-piece.d.ts'), path.join(dir, 'raccoon-piece.d.ts'))
fs.writeFileSync(
	path.join(dir, 'RELEASE.md'),
	section.replace(/^.*\n/, '').trim() +
		'\n\n## Nhúng vào trang\n\n```html\n' +
		embed +
		'\n```\n\nHoặc qua jsDelivr: `https://cdn.jsdelivr.net/gh/trungctr/raccoon-piece@v' +
		version +
		'/raccoon-piece.js`\n'
)

const listFile = path.join(ROOT, 'releases', 'versions.json')
const list = fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile, 'utf8')) : { versions: [] }
list.latest = version
list.versions.unshift({ version: version, date: date, url: url, sha384: sha384, size: lib.length, notes: notes })
fs.writeFileSync(listFile, JSON.stringify(list, null, '\t') + '\n')

pkg.version = version
fs.writeFileSync(path.join(ROOT, 'package.json'), JSON.stringify(pkg, null, 2) + '\n')

// README: thẻ nhúng mẫu giữa <!-- embed:start --> và <!-- embed:end -->, và tag npm
const readmeFile = path.join(ROOT, 'README.md')
const readme = fs
	.readFileSync(readmeFile, 'utf8')
	.replace(
		/<!-- embed:start -->[\s\S]*?<!-- embed:end -->/,
		'<!-- embed:start -->\nBản mới nhất v' + version + ':\n\n```html\n' + embed + '\n```\n<!-- embed:end -->'
	)
	.replace(/raccoon-piece#v[0-9][0-9A-Za-z.-]*/g, 'raccoon-piece#v' + version)
fs.writeFileSync(readmeFile, readme)

console.log('✓ đã đóng gói v' + version + ' vào releases/' + version + '/')
console.log('\nThẻ nhúng:\n  ' + embed)
console.log('\nBước tiếp theo:')
console.log('  git add -A && git commit -m "Phát hành v' + version + '" && git push')
console.log(
	'  gh release create v' +
		version +
		' releases/' +
		version +
		'/raccoon-piece.js releases/' +
		version +
		'/raccoon-piece.d.ts --title "v' +
		version +
		'" --notes-file releases/' +
		version +
		'/RELEASE.md'
)
