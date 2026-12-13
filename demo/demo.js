/*
 * Demo của Raccoon Piece.
 * Mọi nút trên trang chỉ khai báo data-rc-trick trong HTML,
 * phần xử lý nằm hết ở các Trick / Instinct bên dưới.
 */
;(function () {
	'use strict'

	RC.configure({
		componentPath: 'demo/den/', // component của demo nằm trong demo/den/
		cache: 'local', // cất component vào localStorage để thấy "hang" hoạt động
		cacheVersion: '3', // tăng số này mỗi khi sửa file trong demo/den/
		langPath: 'demo/lang/', // bản dịch: demo/lang/vi.lang, demo/lang/en.lang
		defaultLang: 'vi'
	})

	/** Danh sách gấu mèo để nhận nuôi. */
	const RACCOONS = [
		{ name: 'Bông', hobby: 'Rửa táo thật kỹ trước khi ăn' },
		{ name: 'Mochi', hobby: 'Lục thùng rác lúc nửa đêm' },
		{ name: 'Khoai', hobby: 'Leo cây ngắm trăng' },
		{ name: 'Tiêu', hobby: 'Giấu hạt dẻ khắp nơi' },
		{ name: 'Mít', hobby: 'Đeo mặt nạ đi dạo' },
		{ name: 'Bơ', hobby: 'Ngủ nướng tới chiều' },
		{ name: 'Na', hobby: 'Bắt đom đóm' },
		{ name: 'Kem', hobby: 'Nghịch nước ở suối' }
	]

	let adopted = 0
	let feedCount = 0

	/**
	 * Tạo dữ liệu cho 1 thẻ gấu mèo mới.
	 * @returns {{id: string, name: string, hobby: string, food: number}}
	 */
	function nextRaccoon() {
		const r = RACCOONS[adopted % RACCOONS.length]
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
				time: new Date().toLocaleTimeString('vi-VN'),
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
	const LINES = [
		{ who: 'Bông', text: 'Ê Mochi, tối qua lục được gì ngon không?' },
		{ who: 'Mochi', text: 'Nửa ổ bánh mì với một quả táo hơi dập.' },
		{ who: 'Bông', text: 'Táo thì phải rửa thật kỹ rồi mới ăn nha.' },
		{ who: 'Mochi', text: 'Biết rồi. Đeo mặt nạ thì cũng phải sạch sẽ chứ.' },
		{ who: 'Khoai', text: 'Hai đứa nói nhỏ thôi, tui đang ngắm trăng.' },
		{ who: 'Bông', text: 'Nghe nói bầy mình giờ có hang riêng để chém gió đó.' },
		{ who: 'Mochi', text: 'Ừ, dọn hang này không đụng tới hang nuôi bên trên đâu.' },
		{ who: 'Khoai', text: 'Vậy tối nay khỏi lo bị dọn nhầm. Ngủ thôi 💤' }
	]

	let said = 0

	/**
	 * Câu chém gió tiếp theo; Mochi ngồi bên phải, còn lại bên trái.
	 * @returns {{who: string, text: string, side: string}}
	 */
	function nextLine() {
		const line = LINES[said % LINES.length]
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

	// Trick dạng object: chỉ dò đúng các thuộc tính khai báo
	RC.trick('mood', {
		details: { 'data-mood': '', 'data-mood-group': '' },
		enforce: function (detail) {
			document.getElementById('mood').textContent =
				'Tâm trạng hôm nay: ' + detail['data-mood']
			track('mood', detail)
		}
	})

	RC.trick('clear-log', function () {
		document.getElementById('paw-log').replaceChildren()
	})

	/* --------------------------------------------------------------- Mask */

	RC.trick('toggle-mask', function (detail) {
		RC.configure({ mask: !RC.config.mask })
		document.getElementById('rc-mask').hidden = !RC.config.mask
		document.getElementById('mask-toggle').textContent = RC.config.mask
			? '🙈 Tắt Mask'
			: '🎭 Bật Mask'
		track('toggle-mask', detail)
	})

	/* ------------------------------------------------------------- Suy tư */

	/** Những điều gấu mèo hay nghĩ. */
	const THOUGHTS = [
		'Hang nhỏ thôi, nhưng cái gì cần là có.',
		'Vòng lặp à? JavaScript làm tốt việc đó lâu rồi.',
		'Mỗi mánh khoé một việc. Mánh này hỏng, mánh khác vẫn chạy.',
		'Rửa sạch dữ liệu trước khi ăn. Cẩn thận chẳng bao giờ thừa.',
		'Không cần build. Thả file vào trang là chạy.',
		'Đường cũ vẫn đi được: link phiên bản cũ không bao giờ đổi.',
		'Muốn thêm router? Cứ dùng thư viện khác, mình đứng cạnh được.',
		'Ít luật lệ thì ít thứ phải nhớ.'
	]
	let thoughtIndex = 0

	RC.trick('ponder', function (detail, event) {
		thoughtIndex = (thoughtIndex + 1) % THOUGHTS.length
		const bubble = document.getElementById('ponder-bubble')
		bubble.textContent = THOUGHTS[thoughtIndex]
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
			button.textContent = '✓ Đã chép'
			setTimeout(function () {
				button.textContent = buttonLabels.get(button)
			}, 1500)
		})
	})

	/**
	 * Đọc releases/versions.json rồi thả mỗi phiên bản thành 1 thẻ, kèm ghi chú.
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
						badge: v.version === list.latest ? 'mới nhất' : '',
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

	/** Dịch phần đa ngữ của trang và thả thẻ chào bằng ngôn ngữ đang dùng. */
	function speakUp() {
		const current = RC.lang()
		document.getElementById('current-lang').textContent = current === 'en' ? 'English' : 'Tiếng Việt'
		document.querySelectorAll('[data-rc-trick="speak"]').forEach(function (button) {
			button.setAttribute('aria-pressed', String(button.getAttribute('data-lang') === current))
		})
		RC.translate('lang')
		RC.swap('greeting', 'greeting', { name: 'Bông', count: adopted })
	}

	/* --------------------------------------------------------------- Khởi động */

	document.getElementById('version').textContent = RC.version

	RC.swap('raccoon-card', 'pack', [nextRaccoon(), nextRaccoon(), nextRaccoon()]).then(updateStats)
	chat.drop('chat-line', 'chat', [nextLine(), nextLine()]).then(updateChat)
	speakUp()
	loadReleases()
})()
