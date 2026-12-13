/*
 * Demo của Raccoon Piece.
 * Mọi nút trên trang chỉ khai báo data-rc-trick trong HTML,
 * phần xử lý nằm hết ở các Trick / Instinct bên dưới.
 * Chữ giao diện viết dạng _(mã, "ghi chú") trong HTML / component và RC._() trong JS,
 * bản dịch nằm ở demo/lang/vi.lang và demo/lang/en.lang.
 */
;(function () {
	'use strict'

	RC.configure({
		componentPath: 'demo/den/', // component của demo nằm trong demo/den/
		cache: 'local', // cất component vào localStorage để thấy "hang" hoạt động
		cacheVersion: '4', // tăng số này mỗi khi sửa file trong demo/den/
		langPath: 'demo/lang/', // bản dịch: demo/lang/vi.lang, demo/lang/en.lang
		defaultLang: 'vi'
	})

	// thẻ <html> mang đúng ngôn ngữ đang dùng ngay từ đầu (trình đọc màn hình, CSS [data-only])
	document.documentElement.lang = RC.lang()

	/*
	 * Chữ trong JS dịch bằng RC._(), gọi lúc cần (sau RC.ready()), nên các danh sách
	 * dưới đây là hàm trả về mảng chứ không phải mảng dựng sẵn.
	 */

	/** Danh sách gấu mèo để nhận nuôi. */
	function raccoons() {
		return [
			{ name: 'Bông', hobby: RC._(0x810, 'Rửa táo thật kỹ trước khi ăn') },
			{ name: 'Mochi', hobby: RC._(0x811, 'Lục thùng rác lúc nửa đêm') },
			{ name: 'Khoai', hobby: RC._(0x812, 'Leo cây ngắm trăng') },
			{ name: 'Tiêu', hobby: RC._(0x813, 'Giấu hạt dẻ khắp nơi') },
			{ name: 'Mít', hobby: RC._(0x814, 'Đeo mặt nạ đi dạo') },
			{ name: 'Bơ', hobby: RC._(0x815, 'Ngủ nướng tới chiều') },
			{ name: 'Na', hobby: RC._(0x816, 'Bắt đom đóm') },
			{ name: 'Kem', hobby: RC._(0x817, 'Nghịch nước ở suối') }
		]
	}

	let adopted = 0
	let feedCount = 0

	/**
	 * Tạo dữ liệu cho 1 thẻ gấu mèo mới.
	 * @returns {{id: string, name: string, hobby: string, food: number}}
	 */
	function nextRaccoon() {
		const list = raccoons()
		const r = list[adopted % list.length]
		adopted++
		return { id: 'raccoon-' + adopted, name: r.name, hobby: r.hobby, food: 0 }
	}

	/** Cập nhật số gấu mèo trong bầy và số component đã cất trong hang. */
	function updateStats() {
		document.getElementById('pack-count').textContent =
			document.querySelectorAll('#pack .card').length
		document.getElementById('den-count').textContent = countDen('')
	}

	/**
	 * Ghi 1 dấu chân vào nhật ký bằng component paw-log-item.
	 * @param {string} name - tên Trick vừa chạy
	 * @param {Object} detail - detail Trick nhận được
	 * @returns {Promise} xong khi dòng nhật ký đã được chèn
	 */
	function track(name, detail) {
		return RC.drop(
			'paw-log-item',
			'paw-log',
			{
				time: new Date().toLocaleTimeString(RC.lang()),
				trick: name,
				detail: JSON.stringify(detail)
			},
			'afterbegin'
		).then(function (log) {
			// giữ tối đa 12 dòng
			while (log && log.children.length > 12) log.lastElementChild.remove()
			updateStats()
		})
	}

	/* ---------------------------------------------------------------- Den */

	RC.trick({
		adopt: function (detail) {
			RC.drop('raccoon-card', 'pack', nextRaccoon()).then(updateStats)
			track('adopt', detail)
		},
		'adopt-first': function (detail) {
			RC.drop('raccoon-card', 'pack', nextRaccoon(), 'afterbegin').then(updateStats)
			track('adopt-first', detail)
		},
		'swap-pack': function (detail) {
			// truyền mảng: mỗi phần tử thành 1 thẻ
			RC.swap('raccoon-card', 'pack', [nextRaccoon(), nextRaccoon(), nextRaccoon()]).then(updateStats)
			track('swap-pack', detail)
		},
		'clean-den': function (detail) {
			// ghi nhật ký trước rồi mới dọn: dòng nhật ký cũng là 1 component (paw-log-item),
			// nếu dọn trước thì track() lại tha nó về hang ngay và hang không bao giờ về 0
			track('clean-den', detail).then(function () {
				RC.cleanDen()
				updateStats()
			})
		}
	})

	/* ------------------------------------------------------- Den thứ hai */

	/** Hang riêng cho khung chat: thư mục riêng, danh sách allow riêng, cacheVersion riêng, dọn riêng. */
	const chat = RC.den({
		name: 'chat',
		componentPath: 'demo/chat/',
		allow: ['chat-line'], // hang chat chỉ tải đúng 1 component này
		cache: 'local',
		cacheVersion: '1'
	})

	/** Kịch bản chém gió của bầy gấu mèo. */
	function lines() {
		return [
			{ who: 'Bông', text: RC._(0x290, 'Ê Mochi, tối qua lục được gì ngon không?') },
			{ who: 'Mochi', text: RC._(0x291, 'Nửa ổ bánh mì với một quả táo hơi dập.') },
			{ who: 'Bông', text: RC._(0x292, 'Táo thì phải rửa thật kỹ rồi mới ăn nha.') },
			{ who: 'Mochi', text: RC._(0x293, 'Biết rồi. Đeo mặt nạ thì cũng phải sạch sẽ chứ.') },
			{ who: 'Khoai', text: RC._(0x294, 'Hai đứa nói nhỏ thôi, tui đang ngắm trăng.') },
			{ who: 'Bông', text: RC._(0x295, 'Nghe nói bầy mình giờ có hang riêng để chém gió đó.') },
			{ who: 'Mochi', text: RC._(0x296, 'Ừ, dọn hang này không đụng tới hang nuôi bên trên đâu.') },
			{ who: 'Khoai', text: RC._(0x297, 'Vậy tối nay khỏi lo bị dọn nhầm. Ngủ thôi 💤') }
		]
	}

	let said = 0

	/**
	 * Câu chém gió tiếp theo; Mochi ngồi bên phải, còn lại bên trái.
	 * @returns {{who: string, text: string, side: string}}
	 */
	function nextLine() {
		const list = lines()
		const line = list[said % list.length]
		said++
		return { who: line.who, text: line.text, side: line.who === 'Mochi' ? 'right' : 'left' }
	}

	/**
	 * Đếm component đã cất trong 1 den.
	 * Chỉ để minh hoạ: key cache có dạng tiền tố + tên den + '|' + ...
	 * @param {string} name - tên den ('' là den mặc định)
	 * @returns {number}
	 */
	function countDen(name) {
		try {
			return Object.keys(localStorage).filter(function (k) {
				return k.indexOf(RC.config.cachePrefix + name + '|') === 0
			}).length
		} catch (e) {
			return 0
		}
	}

	/** Cập nhật số câu, số component trong hang chat và cuộn xuống câu mới nhất. */
	function updateChat() {
		const box = document.getElementById('chat')
		document.getElementById('chat-count').textContent = box.children.length
		document.getElementById('chat-den-count').textContent = countDen(chat.name)
		box.scrollTop = box.scrollHeight
		updateStats()
	}

	RC.trick({
		'chat-say': function (detail) {
			chat.drop('chat-line', 'chat', nextLine()).then(updateChat)
			track('chat-say', detail)
		},
		'chat-burst': function (detail) {
			// mảng: mỗi phần tử thành 1 câu, xếp chồng theo chiều dọc
			chat.drop('chat-line', 'chat', [nextLine(), nextLine(), nextLine()]).then(updateChat)
			track('chat-burst', detail)
		},
		'chat-restart': function (detail) {
			said = 0
			chat.swap('chat-line', 'chat', nextLine()).then(updateChat)
			track('chat-restart', detail)
		},
		'chat-clean': function (detail) {
			chat.cleanDen()
			updateChat()
			track('chat-clean', detail)
		}
	})

	/* ---------------------------------------------------------------- Paw */

	// Instinct chạy trước Trick cùng tên
	RC.instinct('feed', function () {
		feedCount++
		document.getElementById('feed-count').textContent = feedCount
	})

	RC.trick('feed', function (detail) {
		const food = document.querySelector('#' + detail.raccoon + ' [data-food]')
		if (food) food.textContent = Number(food.textContent) + 1
		track('feed', detail)
	})

	RC.trick('release', function (detail) {
		const card = document.getElementById(detail.raccoon)
		if (card) card.remove()
		updateStats()
		track('release', detail)
	})

	RC.trick('poke', function (detail, event) {
		const face = event.target.closest('[data-rc-trick="poke"]')
		face.classList.remove('wiggle')
		void face.offsetWidth // khởi động lại animation
		face.classList.add('wiggle')
		track('poke', detail)
	})

	/* ---------------------------------------------------------- Tâm trạng */

	/** Các tâm trạng: khoá (dùng trong data-mood và localStorage) -> chữ đã dịch. */
	function moods() {
		return {
			calm: RC._(0x020, '😌 bình thường'),
			hungry: RC._(0x021, '😋 đói bụng'),
			sleepy: RC._(0x022, '😴 buồn ngủ'),
			excited: RC._(0x023, '🤩 phấn khích'),
			thoughtful: RC._(0x024, '🤔 trầm tư'),
			grumpy: RC._(0x025, '😤 cáu kỉnh'),
			cuddly: RC._(0x026, '🥰 muốn được ôm')
		}
	}

	/** @param {string} key - khoá tâm trạng */
	function setMood(key) {
		const list = moods()
		document.getElementById('mood').textContent = list[key] || list.calm
	}

	// Trick dạng object: chỉ dò đúng các thuộc tính khai báo
	RC.trick('mood', {
		details: { 'data-mood': '', 'data-mood-group': '' },
		enforce: function (detail) {
			setMood(detail['data-mood'])
			track('mood', detail)
		}
	})

	/**
	 * Lấy 1 số nguyên ngẫu nhiên từ 0 tới max (tính cả max) qua API miễn phí của random.org
	 * (không cần key, cho phép gọi từ trình duyệt). random.org chậm hoặc hết lượt thì dùng
	 * crypto.getRandomValues của trình duyệt.
	 * @param {number} max
	 * @returns {Promise<{value: number, source: string}>}
	 */
	function randomInt(max) {
		const url =
			'https://www.random.org/integers/?num=1&min=0&max=' + max + '&col=1&base=10&format=plain&rnd=new'
		const stop = new AbortController()
		const timer = setTimeout(function () {
			stop.abort()
		}, 4000)
		return fetch(url, { signal: stop.signal })
			.then(function (response) {
				if (!response.ok) throw new Error('random.org trả về ' + response.status)
				return response.text()
			})
			.then(function (text) {
				const value = Number(text.trim())
				// chỉ nhận đúng 1 số nguyên trong khoảng, còn lại coi như lỗi
				if (!Number.isInteger(value) || value < 0 || value > max) throw new Error('random.org trả về lạ')
				return { value: value, source: 'random.org' }
			})
			.catch(function () {
				const box = new Uint32Array(1)
				crypto.getRandomValues(box)
				return { value: box[0] % (max + 1), source: 'crypto' }
			})
			.finally(function () {
				clearTimeout(timer)
			})
	}

	/** Key localStorage lưu tâm trạng của ngày hôm nay. */
	const MOOD_KEY = 'rc-demo-mood'

	/** @returns {string} ngày hôm nay theo giờ máy, dạng 2026-12-13 */
	function today() {
		const d = new Date()
		const pad = function (n) {
			return (n < 10 ? '0' : '') + n
		}
		return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
	}

	/**
	 * Tâm trạng hôm nay: mỗi ngày bốc thăm 1 lần bằng random.org rồi nhớ trong localStorage,
	 * những lần mở trang sau trong ngày dùng lại kết quả đó.
	 * @returns {Promise<{day: string, mood: string, source: string}>}
	 */
	function dailyMood() {
		const keys = Object.keys(moods())
		let saved = null
		try {
			saved = JSON.parse(localStorage.getItem(MOOD_KEY))
		} catch (e) {
			saved = null
		}
		if (saved && saved.day === today() && keys.indexOf(saved.mood) >= 0) return Promise.resolve(saved)
		return randomInt(keys.length - 1).then(function (pick) {
			const mood = { day: today(), mood: keys[pick.value], source: pick.source }
			try {
				localStorage.setItem(MOOD_KEY, JSON.stringify(mood))
			} catch (e) {
				// localStorage bị chặn: hôm nay mỗi lần mở trang sẽ bốc lại
			}
			return mood
		})
	}

	RC.trick('clear-log', function () {
		document.getElementById('paw-log').replaceChildren()
	})

	/* --------------------------------------------------------------- Mask */

	RC.trick('toggle-mask', function (detail) {
		RC.configure({ mask: !RC.config.mask })
		document.getElementById('rc-mask').hidden = !RC.config.mask
		document.getElementById('mask-toggle').textContent = RC.config.mask
			? RC._(0x406, '🙈 Tắt Mask')
			: RC._(0x405, '🎭 Bật Mask')
		track('toggle-mask', detail)
	})

	/* ------------------------------------------------------------- Suy tư */

	/** Những điều gấu mèo hay nghĩ. */
	function thoughts() {
		return [
			RC._(0x510, 'Hang nhỏ thôi, nhưng cái gì cần là có.'),
			RC._(0x511, 'Vòng lặp à? JavaScript làm tốt việc đó lâu rồi.'),
			RC._(0x512, 'Mỗi mánh khoé một việc. Mánh này hỏng, mánh khác vẫn chạy.'),
			RC._(0x513, 'Rửa sạch dữ liệu trước khi ăn. Cẩn thận chẳng bao giờ thừa.'),
			RC._(0x514, 'Không cần build. Thả file vào trang là chạy.'),
			RC._(0x515, 'Đường cũ vẫn đi được: link phiên bản cũ không bao giờ đổi.'),
			RC._(0x516, 'Muốn thêm router? Cứ dùng thư viện khác, mình đứng cạnh được.'),
			RC._(0x517, 'Ít luật lệ thì ít thứ phải nhớ.')
		]
	}
	let thoughtIndex = 0

	RC.trick('ponder', function (detail, event) {
		const list = thoughts()
		thoughtIndex = (thoughtIndex + 1) % list.length
		const bubble = document.getElementById('ponder-bubble')
		bubble.textContent = list[thoughtIndex]
		bubble.classList.remove('pop')
		void bubble.offsetWidth // khởi động lại animation
		bubble.classList.add('pop')
		const raccoon = event.target.closest('[data-rc-trick="ponder"]')
		raccoon.classList.remove('wiggle')
		void raccoon.offsetWidth
		raccoon.classList.add('wiggle')
		track('ponder', detail)
	})

	/* ----------------------------------------------------------- Phiên bản */

	/** Chữ gốc của các nút "Chép", để trả lại sau khi hiện "Đã chép". */
	const buttonLabels = new WeakMap()

	/**
	 * Chép chữ vào clipboard; trình duyệt cũ hoặc trang không an toàn thì dùng cách dự phòng.
	 * @param {string} text
	 * @returns {Promise<void>}
	 */
	function copyText(text) {
		if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text)
		return new Promise(function (resolve, reject) {
			const area = document.createElement('textarea')
			area.value = text
			area.style.position = 'fixed'
			area.style.opacity = '0'
			document.body.appendChild(area)
			area.select()
			const ok = document.execCommand('copy')
			area.remove()
			ok ? resolve() : reject(new Error('không chép được vào clipboard'))
		})
	}

	RC.trick('copy-embed', function (detail, event) {
		const button = event.target.closest('button')
		if (!buttonLabels.has(button)) buttonLabels.set(button, button.textContent)
		track('copy-embed', { about: detail.about })
		// trả về Promise: nếu chép lỗi, RC tự báo về onError
		return copyText(detail.embed).then(function () {
			button.textContent = RC._(0x60f, '✓ Đã chép')
			setTimeout(function () {
				button.textContent = buttonLabels.get(button)
			}, 1500)
		})
	})

	/**
	 * Đọc releases/versions.json rồi thả mỗi phiên bản thành 1 thẻ, kèm ghi chú.
	 * Ghi chú phát hành là dữ liệu (viết bằng tiếng Việt), không phải chữ giao diện nên không dịch.
	 * @returns {Promise}
	 */
	function loadReleases() {
		return fetch('releases/versions.json')
			.then(function (response) {
				return response.json()
			})
			.then(function (list) {
				const items = list.versions.map(function (v) {
					return {
						version: v.version,
						date: v.date,
						badge: v.version === list.latest ? RC._(0x60e, 'mới nhất') : '',
						file: 'releases/' + v.version + '/raccoon-piece.js',
						embed: '<script src="' + v.url + '" integrity="' + v.sha384 + '" crossorigin="anonymous"></script>'
					}
				})
				return RC.swap('release-item', 'release-list', items).then(function () {
					return Promise.all(
						list.versions.map(function (v) {
							const notes = v.notes.map(function (text) {
								return { text: text }
							})
							return RC.drop('release-note', 'notes-' + v.version, notes)
						})
					)
				})
			})
			.catch(function (error) {
				RC.config.onError(error, { type: 'den', name: 'versions.json' })
			})
	}

	/* ---------------------------------------------------------------- Đa ngữ */

	RC.trick('speak', function (detail) {
		track('speak', detail)
		RC.lang(detail.lang) // lưu lựa chọn rồi tải lại trang bằng ngôn ngữ mới
	})

	/** Dịch cả trang, rồi mới gỡ rc-cloak (dịch lỗi cũng gỡ, để trang không bị ẩn mãi). */
	function speakUp() {
		const current = RC.lang()
		document.title = RC._(0x001, 'Raccoon Piece 🦝 thư viện front-end tí hon')
		document.querySelector('meta[name="description"]').setAttribute('content', RC._(0x002, 'Raccoon Piece: thư viện front-end tí hon, không phụ thuộc. Tha component HTML về hang và để bàn chân nhạy bén lo phần sự kiện.'))
		document.getElementById('current-lang').textContent = current === 'en' ? 'English' : 'Tiếng Việt'
		document.querySelectorAll('#lang [data-rc-trick="speak"]').forEach(function (button) {
			button.setAttribute('aria-pressed', String(button.getAttribute('data-lang') === current))
		})
		// nút ở đầu trang chuyển sang ngôn ngữ còn lại
		document.getElementById('lang-switch').setAttribute('data-lang', current === 'en' ? 'vi' : 'en')
		return RC.translate().finally(function () {
			document.querySelectorAll('.rc-cloak').forEach(function (node) {
				node.classList.remove('rc-cloak')
			})
		})
	}

	/* --------------------------------------------------------------- Khởi động */

	document.getElementById('version').textContent = RC.version

	// chờ file .lang tải xong rồi mới dựng chữ bằng RC._()
	RC.ready()
		.catch(function () {})
		.then(function () {
			speakUp()
			RC.swap('raccoon-card', 'pack', [nextRaccoon(), nextRaccoon(), nextRaccoon()]).then(updateStats)
			chat.drop('chat-line', 'chat', [nextLine(), nextLine()]).then(updateChat)
			RC.swap('greeting', 'greeting', { name: 'Bông', count: adopted })
			loadReleases()
			dailyMood().then(function (mood) {
				setMood(mood.mood)
				track('daily-mood', mood)
			})
		})
})()
