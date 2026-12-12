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

	/** Chèn HTML test vào sandbox và tin cậy nó (HTML do chính test viết). */
	function put(html) {
		sandbox.innerHTML = html
		RC.trust(sandbox)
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
		put('<div id="box"></div>')
		await Promise.all([
			RC.drop('slow-a', 'box'),
			RC.drop('fast-b', 'box'),
			RC.drop('fast-b', 'box', null, 'afterbegin')
		])
		eq(document.getElementById('box').textContent, 'BAB')
	})

	await test('drop: mảng dữ liệu thả lần lượt từng phần tử', async () => {
		put('<div id="box"></div>')
		await RC.drop('item', 'box', [{ v: 1 }, { v: 2 }, { v: 3 }])
		eq(document.getElementById('box').textContent, '123')
	})

	await test('swap: dọn rồi thả, nhận cả Element', async () => {
		put('<div id="box">cũ</div>')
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
		put('<div id="box"></div>')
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
		put('<div id="box"></div>')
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
		put('<div data-user-id="u1"><button data-rc-trick="t-detail" data-rc-about="Chào">x</button></div>')
		click(sandbox.querySelector('button'))
		off()
		eq(got, { about: 'Chào', userId: 'u1' })
		eq(got.roomId, undefined)
	})

	await test('trick dạng object: chỉ dò thuộc tính khai báo', () => {
		let got
		const off = RC.trick('t-spec', { details: { 'data-a': '', 'data-b': '' }, enforce: (d) => (got = d) })
		put('<p data-a="1" data-c="3"><button data-rc-trick="t-spec">x</button></p>')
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
		put('<button data-rc-trick="t-iso"></button><button data-rc-trick="t-async"></button><button data-rc-trick="t-ok"></button>')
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
		put('<button data-rc-trick="t-bad"></button><button data-rc-trick="t-good"></button>')
		sandbox.querySelectorAll('button').forEach((b) => click(b))
		console.error = realError
		offs.forEach((off) => off())
		eq(ran, ['ok'])
	})

	await test('mousedown: chỉ nhận chuột trái', () => {
		const ran = []
		const off = RC.trick('t-md', () => ran.push('md'))
		RC.configure({ trigger: 'mousedown' })
		put('<button data-rc-trick="t-md"></button>')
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
		put('<button data-rc-trick="t-off"></button><button data-rc-trick="t-forget"></button>')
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
		put('<div data-host="h"><span id="host"></span></div>')
		const root = document.getElementById('host').attachShadow({ mode: 'open' })
		root.innerHTML = '<button data-rc-trick="t-shadow" data-inner="i">x</button>'
		RC.trust(root) // Shadow DOM do code tự tạo: tin cậy bằng RC.trust
		click(root.querySelector('button'))
		off()
		eq(got, { inner: 'i', host: 'h' })
	})

	await test('không chặn sự kiện: listener của window vẫn nhận được', () => {
		let reached = false
		const off = RC.trick('t-prop', () => {})
		const listener = () => (reached = true)
		window.addEventListener('click', listener)
		put('<button data-rc-trick="t-prop"></button>')
		click(sandbox.querySelector('button'))
		window.removeEventListener('click', listener)
		off()
		eq(reached, true)
	})

	await test('climb trả null; observation (tên cũ) trả n/a', () => {
		put('<p data-x="1"><b></b></p>')
		const b = sandbox.querySelector('b')
		eq([RC.climb(b, 'data-x'), RC.climb(b, 'data-y'), RC.observation(b, 'data-y')], ['1', null, 'n/a'])
	})

	await test('không tạo hàm global cũ cho tới khi gọi RC.legacy()', () => {
		eq([typeof window.addComponent, typeof window.invoke], ['undefined', 'undefined'])
	})

	await test('RC.legacy(): hàm global cũ và comptTarget dùng được', () => {
		let got
		const off = RC.trick('t-legacy', (d) => (got = d.about))
		put('<button comptTarget="t-legacy" comptAbout="cũ">x</button>')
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
		put('<div id="box"></div>')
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
		put('<div id="box"></div>')
		RC.configure({ cache: false })
		await RC.drop('item', 'box', { v: 1 })
		document.getElementById('box').insertAdjacentHTML('beforeend', '<div data-rc-trick="t-key" data-k="1">x</div>')
		RC.trust('box') // HTML tự chèn: tin cậy bằng RC.trust (tự nhận tabindex, role)
		await RC.drop('item', 'box', { v: 2 })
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
		put('<div data-rc-trick="t-key2"><input id="i"></div><button id="b" data-rc-trick="t-key2"></button>')
		const key = (el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
		key(document.getElementById('i'))
		key(document.getElementById('b'))
		off()
		eq(ran, [])
	})

	await test('mask: mặc định tắt, chỉ nghe chuột khi bật', () => {
		eq(RC.config.mask, false)
		put('<div id="rc-mask"></div><p data-rc-about="đoạn văn">x</p>')
		const panel = document.getElementById('rc-mask')
		const move = () => sandbox.querySelector('p').dispatchEvent(new MouseEvent('mousemove', { bubbles: true }))
		RC.configure({ mask: false })
		move()
		const off = panel.innerText
		RC.configure({ mask: true })
		move()
		eq([off, panel.innerText.split('\n')[0]], ['', 'đoạn văn'])
	})

	/* ------------------------------------------------------------ 3.0.0 */

	await test('tin cậy: HTML gốc của trang và HTML do RC.drop tạo ra gọi được Trick', async () => {
		const got = []
		const off = RC.trick({ 't-static': (d) => got.push(d.from), 't-comp': (d) => got.push(d.from) })
		click(document.querySelector('[data-rc-trick="t-static"]'))
		sandbox.innerHTML = '<div id="box"></div>'
		await RC.drop('with-script', 'box')
		click(sandbox.querySelector('[data-rc-trick="t-comp"]'))
		off()
		eq(got, ['page', 'comp'])
		eq(window.__ranScript, undefined, '<script> trong component không chạy')
	})

	await test('tin cậy: HTML lạ chèn bằng innerHTML không gọi được Trick, chỉ báo 1 lần', async () => {
		const ran = []
		const errors = []
		RC.configure({ onError: (e, info) => errors.push([e.code, info.name]) })
		const off = RC.trick('t-evil', () => ran.push('x'))
		sandbox.innerHTML = '<p data-rc-trick="t-evil" data-id="999">bình luận</p>'
		const p = sandbox.querySelector('p')
		click(p)
		click(p)
		p.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
		off()
		eq([ran, errors], [[], [['RC_UNTRUSTED', 't-evil']]])
		await RC.drop('item', sandbox, { v: 1 }) // drop xử lý bàn phím cho cả vùng đích
		eq(p.hasAttribute('tabindex'), false, 'không thêm tabindex cho HTML lạ')
	})

	await test('tin cậy: bấm HTML lạ nằm trong vùng đáng tin thì chạy Trick bên ngoài, bỏ data-* lạ', () => {
		let got
		RC.configure({ onError: () => {} })
		const off = RC.trick({ 't-outer': (d) => (got = d), 't-inner': () => (got = 'inner') })
		put('<div data-rc-trick="t-outer" data-id="1" data-rc-about="Mở bài"><div id="ugc"></div></div>')
		document.getElementById('ugc').innerHTML =
			'<span data-rc-trick="t-inner" data-id="999" data-extra="lạ" data-rc-about="lạ">x</span>'
		click(sandbox.querySelector('span'))
		off()
		eq(got, { about: 'Mở bài', id: '1' })
	})

	await test('tin cậy: RC.trust() bật lại; gọi lại wake() không tin cậy HTML chèn sau', () => {
		const ran = []
		RC.configure({ onError: () => {} })
		const off = RC.trick('t-later', () => ran.push(1))
		sandbox.innerHTML = '<button data-rc-trick="t-later">x</button>'
		RC.configure({ trigger: 'mousedown' })
		RC.configure({ trigger: 'click' })
		click(sandbox.querySelector('button'))
		RC.trust(sandbox.querySelector('button'))
		click(sandbox.querySelector('button'))
		off()
		eq(ran, [1])
	})

	await test('wash: chặn URL nguy hiểm trong href / src, giữ URL bình thường', () => {
		const errors = []
		RC.configure({ onError: (e) => errors.push(e.code) })
		const a = (u) => RC.wash('<a href="{{u}}">x</a>', { u: u })
		const bad = ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'java\nscript:alert(1)', 'vbscript:x', 'data:text/html,<b>', '\x01javascript:x']
		eq(bad.map(a), bad.map(() => '<a href="#rc-blocked">x</a>'))
		const good = ['https://a.vn/x?q=1&b=2', '/path', 'page.html#top', 'mailto:a@b.vn', 'tel:123', 'data:image/png;base64,AAA', '?q=javascript:1']
		eq(good.map((u) => a(u).indexOf('#rc-blocked')), good.map(() => -1))
		eq(RC.wash('<a href="{{a}}{{b}}">', { a: 'javascript', b: ':alert(1)' }), '<a href="#rc-blocked">', 'ghép nhiều khoá')
		eq(RC.wash("<img alt='a>b' src='{{u}}'>", { u: 'javascript:x' }), "<img alt='a>b' src='#rc-blocked'>", 'dấu > trong thuộc tính khác')
		eq(RC.wash('<iframe src="{{{u}}}">', { u: '&#106;avascript:x' }), '<iframe src="#rc-blocked">', '{{{}}} giải mã ký tự HTML')
		eq(RC.wash('<p title="{{u}}">{{u}}</p>', { u: 'javascript:x' }), '<p title="javascript:x">javascript:x</p>', 'ngoài thuộc tính URL thì giữ nguyên')
		eq(errors.length, bad.length + 3)
	})

	await test('wash: {{khoá}} trong on*, giá trị không nháy hoặc ngoài giá trị thuộc tính thì báo lỗi', () => {
		const code = (t) => {
			try {
				RC.wash(t, { x: '1' })
				return 'ok'
			} catch (e) {
				return e.code
			}
		}
		eq(
			[code('<button onclick="go({{x}})">'), code('<a title={{x}}>'), code('<div {{x}}>'), code('<div class="{{x}}" {{x}}>'), code("<div ONCLICK='{{x}}'>")],
			['RC_UNSAFE_TEMPLATE', 'RC_UNSAFE_TEMPLATE', 'RC_UNSAFE_TEMPLATE', 'RC_UNSAFE_TEMPLATE', 'RC_UNSAFE_TEMPLATE']
		)
		eq([code('<div class="{{x}}">{{x}}</div>'), code('<!-- <div {{x}}> -->'), code('a < {{x}}'), code('<div {{{x}}}>')], ['ok', 'ok', 'ok', 'ok'])
	})

	await test('error.code: lỗi có mã cố định', async () => {
		const code = (p) => p.then(() => 'ok', (e) => e.code)
		const realFetch = window.fetch
		window.fetch = (url, opts) =>
			/hang/.test(url)
				? new Promise((resolve, reject) => opts.signal.addEventListener('abort', () => reject(new Error('abort'))))
				: realFetch(url, opts)
		RC.configure({ onError: () => {}, timeout: 50 })
		try {
			eq(
				[
					await code(RC.forage('../x')),
					await code(RC.den({ allow: ['a'] }).forage('b')),
					await code(RC.forage('khong-co')),
					await code(RC.forage('hang')),
					await code(RC.drop('item', 'khong-co-node')),
					await code(RC.drop('item', sandbox, {}, 'giua'))
				],
				['RC_NAME_BLOCKED', 'RC_NOT_ALLOWED', 'RC_HTTP', 'RC_TIMEOUT', 'RC_NO_TARGET', 'RC_BAD_MODE']
			)
		} finally {
			window.fetch = realFetch
		}
	})

	await test('RC.perform / RC.tricks: gọi Trick bằng code, lỗi vẫn báo về onError', async () => {
		const order = []
		const errors = []
		RC.configure({ onError: (e, info) => errors.push(info.name + ':' + (e.code || e.message)) })
		const off = RC.trick({
			'p-add': (d, e) => {
				order.push('trick:' + e.type)
				return Number(d.a) + Number(d.b)
			},
			'p-obj': { details: { 'data-x': '' }, enforce: (d) => 'obj:' + d['data-x'] },
			'p-bad': () => {
				throw new Error('hỏng')
			}
		})
		const offI = RC.instinct('p-add', () => order.push('instinct'))
		try {
			eq(await RC.perform('p-add', { a: 2, b: 3 }), 5)
			eq(await RC.perform('p-obj', { 'data-x': '1' }), 'obj:1')
			eq(await RC.perform('p-bad').then(() => 'ok', (e) => e.message), 'hỏng')
			eq(await RC.perform('p-khong-co').then(() => 'ok', (e) => e.code), 'RC_NO_TRICK')
			eq(RC.tricks().filter((n) => n.indexOf('p-') === 0), ['p-add', 'p-bad', 'p-obj'])
		} finally {
			off()
			offI()
		}
		eq(order, ['instinct', 'trick:rc:perform'])
		eq(errors, ['p-bad:hỏng', 'p-khong-co:RC_NO_TRICK'])
	})

	/* ------------------------------------------------------------ 3.1.0: đa ngữ */

	const LANG = { langPath: 'fixtures/lang/', defaultLang: 'vi' }

	await test('đa ngữ: drop dịch theo ngôn ngữ chỉ định, thiếu thì ngôn ngữ mặc định, rồi ghi chú', async () => {
		const errors = []
		RC.configure(Object.assign({}, LANG, { lang: 'en', onError: (e) => errors.push(e.code) }))
		put('<div id="box"></div>')
		await RC.drop('hello', 'box', { name: '<i>Bông</i>', comment: '_(0xb12,"x")' })
		const q = (c) => sandbox.querySelector('.' + c)
		eq([q('t').textContent, q('t').title], ['Save', 'Save post'])
		eq([q('v').textContent, q('n').textContent], ['Chỉ có tiếng Việt', 'Ghi chú dự phòng'])
		eq(q('g').textContent, 'Hello <i>Bông</i>, <b>welcome</b> {<i>Bông</i>}', 'bản dịch và dữ liệu đều là chữ')
		eq(q('g').children.length, 0)
		eq([q('u').getAttribute('href'), q('s').getAttribute('href')], ['#rc-blocked', '/en/about'])
		eq(q('d').textContent, '_(0xb12,"x")', 'dữ liệu người dùng không bị dịch')
		eq(errors.sort(), ['RC_NO_TRANSLATION', 'RC_UNSAFE_URL'])
	})

	await test('đa ngữ: RC._ trả về chữ thường, nhận cả số 0xb12 và chuỗi', async () => {
		RC.configure(Object.assign({}, LANG, { lang: 'en' }))
		await RC.ready()
		eq([RC._(0xb12, 'Lưu'), RC._('0x0B12'), RC._(0xb15, 'ghi chú')], ['Save', 'Save', 'Chỉ có tiếng Việt'])
		eq(RC._(0xb14, '', { name: '_(0xb12)' }), 'Hello _(0xb12), <b>welcome</b> {_(0xb12)}', 'dữ liệu không bị dịch')
		RC.configure({ lang: 'vi' })
		await RC.ready()
		eq(RC._(0xb16), 'Dòng 1\nDòng 2')
	})

	await test('đa ngữ: RC.translate chỉ dịch giao diện, không dịch nội dung người dùng', async () => {
		const errors = []
		RC.configure(Object.assign({}, LANG, { lang: 'en', onError: (e) => errors.push(e.code) }))
		put(
			'<div id="ui" title="_(0xb13,\'t\')"><span class="a">_(0xb12,"Lưu")</span>' +
				'<code class="c">_(0xb12,"Lưu")</code><div translate="no" class="no">_(0xb12,"Lưu")</div>' +
				'<input class="i" value="_(0xb12,\'gõ\')" placeholder="_(0xb12,\'p\')">' +
				'<input class="b" type="submit" value="_(0xb12,\'Gửi\')">' +
				'<textarea class="ta" placeholder="_(0xb12,\'p\')">_(0xb12,"gõ")</textarea>' +
				'<button class="o" onclick="_(0xb12,\'x\')">o</button><a class="u" href="_(0xb17,\'/a\')">u</a>' +
				'<div class="ce" contenteditable>_(0xb12,"Lưu")</div><div id="later"></div><div id="dropped"></div></div>'
		)
		document.getElementById('later').innerHTML = '<span class="ugc">_(0xb12,"x")</span>'
		await RC.drop('item', 'dropped', { v: '_(0xb12,"x")' })
		await RC.translate('ui')
		const q = (c) => sandbox.querySelector('.' + c)
		eq(
			[document.getElementById('ui').title, q('a').textContent, q('i').placeholder, q('b').value, q('ta').placeholder],
			['Save post', 'Save', 'Save', 'Save', 'Save'],
			'giao diện được dịch'
		)
		eq(
			[q('c').textContent, q('no').textContent, q('i').getAttribute('value'), q('ta').value, q('o').getAttribute('onclick'), q('ce').textContent, q('ugc').textContent, document.getElementById('dropped').textContent.trim()],
			['_(0xb12,"Lưu")', '_(0xb12,"Lưu")', "_(0xb12,'gõ')", '_(0xb12,"gõ")', "_(0xb12,'x')", '_(0xb12,"Lưu")', '_(0xb12,"x")', '_(0xb12,"x")'],
			'nội dung người dùng và mã nguồn giữ nguyên'
		)
		eq([q('u').getAttribute('href'), errors], ['#rc-blocked', ['RC_UNSAFE_URL']])
	})

	await test('đa ngữ: mã ngôn ngữ lạ bị chặn, file thiếu không làm hỏng trang, chưa cấu hình thì hiện ghi chú', async () => {
		const errors = []
		RC.configure({ onError: (e) => errors.push(e.code) })
		eq([RC.lang(), RC.wash('<b>_(0xb12,"Lưu")</b>'), errors], [null, '<b>Lưu</b>', []], 'chưa dùng đa ngữ')
		RC.configure(LANG)
		eq(RC.lang(), 'vi')
		eq(RC.lang('en', false), 'en')
		let code = ''
		try {
			RC.lang('../x', false)
		} catch (e) {
			code = e.code
		}
		eq(code, 'RC_BAD_LANG')
		RC.configure({ lang: 'fr' })
		await RC.ready()
		await RC.ready()
		eq(RC._(0xb12, 'ghi chú'), 'Lưu', 'thiếu file fr thì dùng vi')
		RC.configure({ lang: '../../x' })
		await RC.ready()
		eq(errors, ['RC_HTTP', 'RC_BAD_LANG'], 'RC.lang() ném lỗi trực tiếp; file thiếu và mã lạ báo về onError')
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
