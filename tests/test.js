/*
 * Bộ test của Raccoon Piece. Không cần thư viện test nào:
 *   - mở tests/test.html qua web server để xem kết quả trên trình duyệt
 *   - hoặc chạy "node tests/run.js" (Chrome headless) như trên CI
 */
;(async function () {
	'use strict'

	const DEFAULTS = Object.assign({}, RC.config)
	const results = []
	const sandbox = document.getElementById('sandbox')
	const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

	function eq(actual, expected, label) {
		const a = JSON.stringify(actual)
		const b = JSON.stringify(expected)
		if (a !== b) throw new Error((label ? label + ': ' : '') + 'mong đợi ' + b + ', nhận ' + a)
	}

	function click(node, init) {
		node.dispatchEvent(new MouseEvent('click', Object.assign({ bubbles: true, composed: true }, init)))
	}

	async function test(name, fn) {
		RC.configure(Object.assign({}, DEFAULTS, { componentPath: 'fixtures/' }))
		try {
			localStorage.clear()
		} catch (e) {}
		sandbox.replaceChildren()
		try {
			await fn()
			results.push({ name: name, ok: true })
		} catch (error) {
			results.push({ name: name, ok: false, error: String((error && error.message) || error) })
		}
	}

	/* ------------------------------------------------------------ Den */

	await test('wash: thay khoá, giữ khoá thiếu, null thành rỗng', () => {
		eq(RC.wash('{{a}}-{{ a }}-{{b}}-{{c}}', { a: 1, c: null }), '1-1-{{b}}-')
	})

	await test('wash: khoá lồng nhau {{user.name}}', () => {
		eq(RC.wash('{{user.name}}/{{user.age}}', { user: { name: 'Bông' } }), 'Bông/{{user.age}}')
	})

	await test('wash: mặc định mã hoá HTML, {{{x}}} chèn nguyên', () => {
		eq(RC.wash('{{x}}|{{{x}}}', { x: '<b>"' }), '&lt;b&gt;&quot;|<b>"')
		eq(RC.wash('{{x}}', { x: '<b>' }, false), '<b>')
	})

	await test('drop: chèn đúng thứ tự gọi dù file tải xong lệch nhau', async () => {
		sandbox.innerHTML = '<div id="box"></div>'
		await Promise.all([
			RC.drop('slow-a', 'box'),
			RC.drop('fast-b', 'box'),
			RC.drop('fast-b', 'box', null, 'afterbegin')
		])
		eq(document.getElementById('box').textContent, 'BAB')
	})

	await test('drop: mảng dữ liệu thả lần lượt từng phần tử', async () => {
		sandbox.innerHTML = '<div id="box"></div>'
		await RC.drop('item', 'box', [{ v: 1 }, { v: 2 }, { v: 3 }])
		eq(document.getElementById('box').textContent, '123')
	})

	await test('swap: dọn rồi thả, nhận cả Element', async () => {
		sandbox.innerHTML = '<div id="box">cũ</div>'
		await RC.swap('item', document.getElementById('box'), { v: 'mới' })
		eq(document.getElementById('box').innerHTML, '<i>mới</i>')
	})

	await test('drop: reject và báo onError khi thiếu node hoặc file 404', async () => {
		const errors = []
		RC.configure({ onError: (e, info) => errors.push(info.type + ':' + info.name) })
		const a = await RC.drop('item', 'khong-co').then(() => 'resolved', () => 'rejected')
		const b = await RC.drop('khong-co-file', sandbox).then(() => 'resolved', () => 'rejected')
		eq([a, b], ['rejected', 'rejected'])
		eq(errors, ['den:item', 'den:khong-co-file'])
	})

	await test('cache mặc định: chỉ trong bộ nhớ, không ghi localStorage', async () => {
		RC.cleanDen()
		await RC.forage('item')
		eq(Object.keys(localStorage), [])
	})

	await test("cache 'local': key có phiên bản + URL, bỏ bản cũ, không đụng dữ liệu khác", async () => {
		localStorage.setItem('rc-den:cu:http://x/y.html', 'cũ')
		localStorage.setItem('cua-app-khac', 'giữ')
		RC.configure({ cache: 'local', cacheVersion: '7' })
		await RC.forage('item')
		const keys = Object.keys(localStorage).sort()
		eq(keys, ['cua-app-khac', 'rc-den:|7|' + new URL('fixtures/item.html', document.baseURI).href])
	})

	await test('cache: lần sau lấy trong hang, không tải lại', async () => {
		RC.cleanDen()
		let fetches = 0
		const realFetch = window.fetch
		window.fetch = function () {
			fetches++
			return realFetch.apply(this, arguments)
		}
		try {
			await RC.forage('item')
			await RC.forage('item')
			await Promise.all([RC.forage('fast-b'), RC.forage('fast-b')])
		} finally {
			window.fetch = realFetch
		}
		eq(fetches, 2)
	})

	/* ------------------------------------------------------------ Nhiều den */

	await test('RC.den: thư mục riêng, cài đặt khác lấy theo config chung', async () => {
		sandbox.innerHTML = '<div id="box"></div>'
		const a = RC.den({ name: 'a', componentPath: 'fixtures/den-a/' })
		eq(a.name, 'a')
		await a.drop('item', 'box', { v: 1 })
		await RC.drop('item', 'box', { v: 2 })
		await a.swap('item', 'box', [{ v: 3 }, { v: '<b>' }])
		eq(document.getElementById('box').innerHTML.replace(/\n/g, ''), '<i>A3</i><i>A&lt;b&gt;</i>')
		eq(a.wash('{{x}}', { x: '<b>' }), '&lt;b&gt;')
		eq(RC.den({ escape: false }).wash('{{x}}', { x: '<b>' }), '<b>')
	})

	await test('RC.den: 2 den khác cacheVersion không xoá cache của nhau', async () => {
		const url = (p) => new URL(p, document.baseURI).href
		localStorage.setItem('rc-den:7:http://x/y.html', 'key kiểu 2.0')
		localStorage.setItem('rc-den:v1|0|http://x/y.html', 'bản cũ của v1')
		localStorage.setItem('rc-den:v2|0|http://x/y.html', 'bản cũ của v2')
		const a = RC.den({ name: 'v1', componentPath: 'fixtures/den-a/', cache: 'local', cacheVersion: '1' })
		const b = RC.den({ name: 'v2', cache: 'local', cacheVersion: '2' })
		await a.forage('item')
		await b.forage('item')
		let fetches = 0
		const realFetch = window.fetch
		window.fetch = function () {
			fetches++
			return realFetch.apply(this, arguments)
		}
		try {
			eq(await a.forage('item'), '<i>A{{v}}</i>\n')
		} finally {
			window.fetch = realFetch
		}
		eq(fetches, 0, 'lần 2 lấy trong hang')
		eq(Object.keys(localStorage).sort(), [
			'rc-den:v1|1|' + url('fixtures/den-a/item.html'),
			'rc-den:v2|2|' + url('fixtures/item.html')
		])
	})

	await test('RC.den: cleanDen của den chỉ dọn hang của den đó', async () => {
		const a = RC.den({ name: 'ca', cache: 'local' })
		const b = RC.den({ name: 'cb', cache: 'local' })
		const m = RC.den({ name: 'cm', cache: 'memory' })
		await Promise.all([a.forage('item'), a.forage('fast-b'), b.forage('item'), m.forage('item')])
		a.cleanDen('item')
		eq(Object.keys(localStorage).length, 2, 'chỉ bỏ 1 component')
		a.cleanDen()
		eq(Object.keys(localStorage).map((k) => k.split('|')[0]), ['rc-den:cb'])
		let fetches = 0
		const realFetch = window.fetch
		window.fetch = function () {
			fetches++
			return realFetch.apply(this, arguments)
		}
		try {
			await m.forage('item')
			RC.cleanDen()
			await m.forage('item')
		} finally {
			window.fetch = realFetch
		}
		eq([fetches, Object.keys(localStorage).length], [1, 0], 'RC.cleanDen() dọn mọi den')
	})

	await test('RC.den: lỗi ghi tên den, chặn domain lạ, cảnh báo tuỳ chọn sai', async () => {
		const errors = []
		const warns = []
		const realWarn = console.warn
		console.warn = (m) => warns.push(m)
		RC.configure({ onError: (e, info) => errors.push(info) })
		let d
		try {
			d = RC.den({ name: 'shop', trigger: 'mousedown' })
		} finally {
			console.warn = realWarn
		}
		eq(warns.length, 1, 'cảnh báo trigger')
		sandbox.innerHTML = '<div id="box"></div>'
		await d.drop('khong-co', 'box').catch(() => {})
		eq(errors[0], { type: 'den', name: 'khong-co', target: 'box', den: 'shop' })
		let blocked = false
		await d.forage('//evil.example/x').catch(() => (blocked = true))
		const ok = RC.den({ domain: 'https://cdn.example/' })
		let url = ''
		const realFetch = window.fetch
		window.fetch = (u) => ((url = u), Promise.reject(new Error('không mạng')))
		try {
			await ok.forage('nut').catch(() => {})
		} finally {
			window.fetch = realFetch
		}
		eq([blocked, url], [true, 'https://cdn.example/fixtures/nut.html'])
	})

	/* ------------------------------------------------------------ Paw */

	await test('trick: detail gồm about + data-*, thiếu thì undefined', () => {
		let got
		const off = RC.trick('t-detail', (d) => (got = d))
		sandbox.innerHTML =
			'<div data-user-id="u1"><button data-rc-trick="t-detail" data-rc-about="Chào">x</button></div>'
		click(sandbox.querySelector('button'))
		off()
		eq(got, { about: 'Chào', userId: 'u1' })
		eq(got.roomId, undefined)
	})

	await test('trick dạng object: chỉ dò thuộc tính khai báo', () => {
		let got
		const off = RC.trick('t-spec', { details: { 'data-a': '', 'data-b': '' }, enforce: (d) => (got = d) })
		sandbox.innerHTML = '<p data-a="1" data-c="3"><button data-rc-trick="t-spec">x</button></p>'
		click(sandbox.querySelector('button'))
		off()
		eq(got, { 'data-a': '1' })
	})

	await test('cô lập lỗi: Instinct lỗi không chặn Trick, lỗi async được bắt', async () => {
		const ran = []
		const errors = []
		RC.configure({ onError: (e, info) => errors.push(info.type + ':' + info.name) })
		const offs = [
			RC.instinct('t-iso', () => {
				throw new Error('instinct')
			}),
			RC.trick('t-iso', () => ran.push('t-iso')),
			RC.trick('t-async', async () => {
				throw new Error('async')
			}),
			RC.trick('t-ok', () => ran.push('t-ok'))
		]
		sandbox.innerHTML =
			'<button data-rc-trick="t-iso"></button><button data-rc-trick="t-async"></button><button data-rc-trick="t-ok"></button>'
		sandbox.querySelectorAll('button').forEach((b) => click(b))
		await wait(20)
		offs.forEach((off) => off())
		eq(ran, ['t-iso', 't-ok'])
		eq(errors, ['instinct:t-iso', 'trick:t-async'])
	})

	await test('cô lập lỗi: onError tự lỗi cũng không làm vỡ', () => {
		const ran = []
		const realError = console.error
		console.error = () => {}
		RC.configure({
			onError: () => {
				throw new Error('onError hỏng')
			}
		})
		const offs = [
			RC.trick('t-bad', () => {
				throw new Error('x')
			}),
			RC.trick('t-good', () => ran.push('ok'))
		]
		sandbox.innerHTML = '<button data-rc-trick="t-bad"></button><button data-rc-trick="t-good"></button>'
		sandbox.querySelectorAll('button').forEach((b) => click(b))
		console.error = realError
		offs.forEach((off) => off())
		eq(ran, ['ok'])
	})

	await test('mousedown: chỉ nhận chuột trái', () => {
		const ran = []
		const off = RC.trick('t-md', () => ran.push('md'))
		RC.configure({ trigger: 'mousedown' })
		sandbox.innerHTML = '<button data-rc-trick="t-md"></button>'
		const b = sandbox.querySelector('button')
		b.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 2 }))
		b.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
		click(b)
		off()
		eq(ran, ['md'])
	})

	await test('off() và forget() gỡ được Trick / Instinct', () => {
		const ran = []
		const off = RC.trick('t-off', () => ran.push('trick'))
		RC.instinct('t-forget', () => ran.push('instinct'))
		RC.trick('t-forget', () => ran.push('trick2'))
		off()
		RC.forget('t-forget')
		sandbox.innerHTML = '<button data-rc-trick="t-off"></button><button data-rc-trick="t-forget"></button>'
		sandbox.querySelectorAll('button').forEach((b) => click(b))
		eq(ran, [])
	})

	await test('đăng ký trùng tên thì cảnh báo', () => {
		const warns = []
		const realWarn = console.warn
		console.warn = (m) => warns.push(m)
		RC.trick('t-dup', () => {})
		RC.trick('t-dup', () => {})
		console.warn = realWarn
		RC.forget('t-dup')
		eq(warns.length, 1)
	})

	await test('Shadow DOM: bấm nút bên trong vẫn gọi được Trick', () => {
		let got
		const off = RC.trick('t-shadow', (d) => (got = d))
		sandbox.innerHTML = '<div data-host="h"><span id="host"></span></div>'
		const root = document.getElementById('host').attachShadow({ mode: 'open' })
		root.innerHTML = '<button data-rc-trick="t-shadow" data-inner="i">x</button>'
		click(root.querySelector('button'))
		off()
		eq(got, { inner: 'i', host: 'h' })
	})

	await test('không chặn sự kiện: listener của window vẫn nhận được', () => {
		let reached = false
		const off = RC.trick('t-prop', () => {})
		const listener = () => (reached = true)
		window.addEventListener('click', listener)
		sandbox.innerHTML = '<button data-rc-trick="t-prop"></button>'
		click(sandbox.querySelector('button'))
		window.removeEventListener('click', listener)
		off()
		eq(reached, true)
	})

	await test('climb trả null; observation (tên cũ) trả n/a', () => {
		sandbox.innerHTML = '<p data-x="1"><b></b></p>'
		const b = sandbox.querySelector('b')
		eq([RC.climb(b, 'data-x'), RC.climb(b, 'data-y'), RC.observation(b, 'data-y')], ['1', null, 'n/a'])
	})

	await test('không tạo hàm global cũ cho tới khi gọi RC.legacy()', () => {
		eq([typeof window.addComponent, typeof window.invoke], ['undefined', 'undefined'])
	})

	await test('RC.legacy(): hàm global cũ và comptTarget dùng được', () => {
		let got
		const off = RC.trick('t-legacy', (d) => (got = d.about))
		sandbox.innerHTML = '<button comptTarget="t-legacy" comptAbout="cũ">x</button>'
		click(sandbox.querySelector('button'))
		const before = got
		RC.legacy()
		click(sandbox.querySelector('button'))
		off()
		eq([before, got], [undefined, 'cũ'])
		eq(
			[RC.addComponent === RC.drop, RC.spell === RC.trick, window.addComponent === RC.drop, window.RaccoonPiece === RC],
			[true, true, true, true]
		)
	})

	/* ------------------------------------------------------------ 1.2.0 */

	await test('bảo mật: chặn component trỏ ra ngoài domain, không gọi fetch', async () => {
		let fetches = 0
		const realFetch = window.fetch
		window.fetch = function () {
			fetches++
			return realFetch.apply(this, arguments)
		}
		const errors = []
		RC.configure({ componentPath: '', onError: (e) => errors.push(e.message) })
		try {
			const a = await RC.forage('//evil.example/x').then(() => 'tải', () => 'chặn')
			const b = await RC.drop('https://evil.example/x', sandbox).then(() => 'tải', () => 'chặn')
			eq([a, b, fetches], ['chặn', 'chặn', 0])
			eq(errors.length, 1, 'drop báo về onError')
		} finally {
			window.fetch = realFetch
		}
	})

	await test('bảo mật: tên component không thoát được khỏi thư mục, không gọi fetch', async () => {
		let fetches = 0
		const realFetch = window.fetch
		window.fetch = function () {
			fetches++
			return realFetch.apply(this, arguments)
		}
		const bad = ['../item', 'a/../../item', './item', '/item', '.hidden', 'a//b', 'x?', 'x#', '%2e%2e/item', '..\\item', 'a\\b', 'javascript:x', ' item', '', 'a/', null]
		const results = []
		try {
			for (const name of bad) results.push(await RC.forage(name).then(() => 'tải ' + name, () => 'chặn'))
			results.push(await RC.den({ componentPath: 'fixtures/den-a/' }).forage('../item').then(() => 'tải den', () => 'chặn'))
		} finally {
			window.fetch = realFetch
		}
		eq(results.filter((r) => r !== 'chặn'), [])
		eq(fetches, 0)
		eq(await RC.forage('den-a/item'), '<i>A{{v}}</i>\n', 'thư mục con hợp lệ vẫn dùng được')
	})

	await test('bảo mật: allow chỉ cho đúng component / thư mục con trong danh sách', async () => {
		const errors = []
		RC.configure({ onError: (e) => errors.push(e.message) })
		const list = ['item', 'den-a/']
		const d = RC.den({ name: 'allow', allow: list })
		list.push('fast-b') // sửa mảng gốc sau khi tạo den: không nới được den
		const tryLoad = (den, name) => den.forage(name).then(() => 'tải', () => 'chặn')
		eq(
			[await tryLoad(d, 'item'), await tryLoad(d, 'den-a/item'), await tryLoad(d, 'fast-b'), await tryLoad(d, 'item2')],
			['tải', 'tải', 'chặn', 'chặn']
		)
		sandbox.innerHTML = '<div id="box"></div>'
		await d.drop('fast-b', 'box').catch(() => {})
		eq(errors.length, 1)
		eq(/allow/.test(errors[0]), true, 'báo rõ lý do')
		// cách viết ngắn: RC.den('thư mục/', 'component')
		const short = RC.den('den-a/*', 'fast-b')
		eq([await tryLoad(short, 'den-a/item'), await tryLoad(short, 'fast-b'), await tryLoad(short, 'item')], ['tải', 'tải', 'chặn'])
		// allow trong RC.configure áp dụng cho den mặc định
		RC.configure({ allow: ['fast-b'] })
		eq([await tryLoad(RC, 'fast-b'), await tryLoad(RC, 'item')], ['tải', 'chặn'])
	})

	await test('bảo mật: server chuyển hướng ra ngoài thư mục component thì chặn', async () => {
		const realFetch = window.fetch
		window.fetch = () => {
			const response = new Response('<img src=x onerror="alert(1)">')
			Object.defineProperty(response, 'url', { value: new URL('uploads/evil.html', document.baseURI).href })
			return Promise.resolve(response)
		}
		RC.configure({ cache: false })
		try {
			eq(await RC.forage('item').then(() => 'tải', (e) => 'chặn: ' + /chuyển hướng/.test(e.message)), 'chặn: true')
		} finally {
			window.fetch = realFetch
		}
	})

	await test('bảo mật: domain đã cấu hình thì được phép', async () => {
		const realFetch = window.fetch
		let asked
		window.fetch = (url) => {
			asked = url
			return Promise.resolve(new Response('<b>cdn</b>'))
		}
		RC.configure({ domain: 'https://cdn.example', componentPath: 'parts/', cache: false })
		try {
			eq(await RC.forage('card'), '<b>cdn</b>')
			eq(asked, 'https://cdn.example/parts/card.html')
		} finally {
			window.fetch = realFetch
		}
	})

	await test('timeout: tải quá lâu thì huỷ request và reject', async () => {
		const realFetch = window.fetch
		let aborted = false
		// request treo mãi, chỉ kết thúc khi bị huỷ
		window.fetch = (url, options) =>
			new Promise((resolve, reject) => {
				options.signal.addEventListener('abort', () => {
					aborted = true
					reject(new DOMException('aborted', 'AbortError'))
				})
			})
		RC.configure({ timeout: 50, cache: false })
		try {
			const result = await RC.forage('treo').then(() => 'xong', (e) => e.message)
			if (!/quá 50ms/.test(result)) throw new Error('mong đợi lỗi quá thời gian, nhận ' + result)
			eq(aborted, true, 'request bị huỷ')
		} finally {
			window.fetch = realFetch
		}
	})

	await test('bàn phím: div có Trick nhận tabindex, role và chạy bằng Enter / Space', async () => {
		const ran = []
		const off = RC.trick('t-key', (d) => ran.push(d.k))
		sandbox.innerHTML = '<div id="box"></div>'
		RC.configure({ cache: false })
		await RC.drop('item', 'box', { v: 1 })
		document.getElementById('box').insertAdjacentHTML('beforeend', '<div data-rc-trick="t-key" data-k="1">x</div>')
		await RC.drop('item', 'box', { v: 2 }) // lần drop sau xử lý cả node mới
		const div = sandbox.querySelector('[data-rc-trick="t-key"]')
		eq([div.getAttribute('tabindex'), div.getAttribute('role')], ['0', 'button'])
		const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
		key(div, 'Enter')
		key(div, ' ')
		key(div, 'a')
		off()
		eq(ran, ['1', '1'])
	})

	await test('bàn phím: bỏ qua ô nhập liệu và nút thật (trình duyệt tự phát click)', () => {
		const ran = []
		const off = RC.trick('t-key2', () => ran.push('x'))
		sandbox.innerHTML =
			'<div data-rc-trick="t-key2"><input id="i"></div><button id="b" data-rc-trick="t-key2"></button>'
		const key = (el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
		key(document.getElementById('i'))
		key(document.getElementById('b'))
		off()
		eq(ran, [])
	})

	await test('mask: mặc định tắt, chỉ nghe chuột khi bật', () => {
		eq(RC.config.mask, false)
		sandbox.innerHTML = '<div id="rc-mask"></div><p data-rc-about="đoạn văn">x</p>'
		const panel = document.getElementById('rc-mask')
		const move = () => sandbox.querySelector('p').dispatchEvent(new MouseEvent('mousemove', { bubbles: true }))
		RC.configure({ mask: false })
		move()
		const off = panel.innerText
		RC.configure({ mask: true })
		move()
		eq([off, panel.innerText.split('\n')[0]], ['', 'đoạn văn'])
	})

	/* ------------------------------------------------------------ Kết quả */

	const failed = results.filter((r) => !r.ok)
	document.getElementById('summary').textContent =
		(failed.length ? '❌ ' : '✅ ') + (results.length - failed.length) + '/' + results.length + ' test đạt'
	const list = document.getElementById('list')
	results.forEach((r) => {
		const li = document.createElement('li')
		li.className = r.ok ? 'ok' : 'fail'
		li.textContent = (r.ok ? '✓ ' : '✗ ') + r.name + (r.error ? ': ' + r.error : '')
		list.appendChild(li)
	})
	document.getElementById('result').textContent = JSON.stringify({
		passed: results.length - failed.length,
		failed: failed.length,
		results: results
	})
})()
