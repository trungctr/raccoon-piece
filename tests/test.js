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

	await test('wash: escape mã hoá HTML', () => {
		eq(RC.wash('{{x}}', { x: '<b>"' }, true), '&lt;b&gt;&quot;')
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

	await test('cache: key có phiên bản + URL, bỏ bản cũ, không đụng dữ liệu khác', async () => {
		localStorage.setItem('rc-den:cu:http://x/y.html', 'cũ')
		localStorage.setItem('cua-app-khac', 'giữ')
		RC.configure({ cacheVersion: '7' })
		await RC.forage('item')
		const keys = Object.keys(localStorage).sort()
		eq(keys, ['cua-app-khac', 'rc-den:7:' + new URL('fixtures/item.html', document.baseURI).href])
	})

	await test('cache: lần sau lấy trong hang, không tải lại', async () => {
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

	await test('tên cũ vẫn dùng được', () => {
		eq(
			[
				RC.addComponent === RC.drop,
				RC.spell === RC.trick,
				window.addComponent === RC.drop,
				window.RaccoonPiece === RC
			],
			[true, true, true, true]
		)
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
