/*
 * Demo của Raccoon Piece.
 * Mọi nút trên trang chỉ khai báo data-rc-trick trong HTML,
 * phần xử lý nằm hết ở các Trick / Instinct bên dưới.
 */
;(function () {
	'use strict'

	RC.configure({
		componentPath: 'demo/den/', // component của demo nằm trong demo/den/
		cacheVersion: '1', // tăng số này mỗi khi sửa file trong demo/den/
		escape: true, // dữ liệu được mã hoá HTML trước khi đổ vào template
		mask: false // Mask tắt sẵn, bật bằng nút trong mục Mask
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
		let cached = 0
		try {
			cached = Object.keys(localStorage).filter(function (k) {
				return k.indexOf(RC.config.cachePrefix) === 0
			}).length
		} catch (e) {}
		document.getElementById('den-count').textContent = cached
	}

	/**
	 * Ghi 1 dấu chân vào nhật ký bằng component paw-log-item.
	 * @param {string} name - tên Trick vừa chạy
	 * @param {Object} detail - detail Trick nhận được
	 */
	function track(name, detail) {
		RC.drop(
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
			RC.swap('raccoon-card', 'pack', nextRaccoon()).then(updateStats)
			track('swap-pack', detail)
		},
		'clean-den': function (detail) {
			RC.cleanDen()
			updateStats()
			track('clean-den', detail)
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

	/* --------------------------------------------------------------- Khởi động */

	document.getElementById('version').textContent = RC.version

	RC.swap('raccoon-card', 'pack', nextRaccoon())
	RC.drop('raccoon-card', 'pack', nextRaccoon())
	RC.drop('raccoon-card', 'pack', nextRaccoon()).then(updateStats)
})()
