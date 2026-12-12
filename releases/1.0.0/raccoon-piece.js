/*
 * RACCOON PIECE 🦝 v1.0.0
 * Thư viện front-end tí hon, không phụ thuộc thư viện khác, gồm 2 phần:
 *   1. Den (hang) - tha component HTML từ server về, cất vào hang (localStorage)
 *                   và "rửa" chúng cùng dữ liệu vào các chỗ {{biến}}
 *   2. Paw (chân) - bàn chân nhạy bén: bắt sự kiện chuột, leo ngược cây DOM tìm
 *                   thuộc tính data-rc-trick rồi gọi Instinct / Trick tương ứng
 *
 * author: Doan Duc Trung
 * Copyright (c) 2022 TrungCTR (https://www.trungctr.com)
 * Licensed under the M.I.T License
 *
 * ------------------------------------------------------------------------
 * CÁCH DÙNG
 *
 *   <script src="raccoon-piece.js"></script>
 *
 *   // DEN: file components/user-card.html chứa  <div>{{name}}</div>
 *   RC.drop('user-card', 'list', { name: 'Lan' })                // thêm vào cuối #list
 *   RC.drop('user-card', 'list', { name: 'Minh' }, 'afterbegin') // thêm vào đầu #list
 *   RC.swap('user-card', 'list', { name: 'Hoa' })                // dọn #list rồi thêm
 *
 *   // PAW: khai báo hành động trong HTML
 *   <div data-rc-trick="openChat" data-rc-about="Mở chat" data-user-id="u1">
 *     <span>bấm vào đây</span>
 *   </div>
 *
 *   // Instinct: hàm không tham số, luôn chạy trước Trick cùng tên
 *   RC.instinct('openChat', () => {...})
 *   // Trick dạng hàm: nhận detail gồm about + mọi data-* trên đường leo
 *   RC.trick('openChat', (detail, event) => console.log(detail.userId))
 *   // Trick dạng object: chỉ nhận đúng các thuộc tính khai báo trong details
 *   RC.trick('openChat', { details: { 'data-user-id': '' }, enforce: (d) => {...} })
 *
 *   // lỗi trong Trick / Instinct / Den không làm dừng các phần khác, chỉ được báo về onError
 *   RC.configure({ onError: (error, info) => console.warn(info.type, info.name, error) })
 *
 *   // cấu hình; đổi cacheVersion mỗi khi sửa component để người dùng nhận bản mới
 *   RC.configure({ componentPath: 'views/', cacheVersion: '2', mask: false })
 * ------------------------------------------------------------------------
 */
/* global Tricks, Instincts, Spells, Mantras, defaultDomain */
;(function (window, document) {
	'use strict'

	const VERSION = '1.0.0'

	/* =====================================================================
	 * CẤU HÌNH
	 * ===================================================================== */

	/**
	 * Cấu hình của thư viện, thay đổi qua RC.configure().
	 * @type {{
	 *   domain: ?string,
	 *   componentPath: string,
	 *   cache: boolean,
	 *   cacheVersion: string,
	 *   cachePrefix: string,
	 *   minifyComponent: boolean,
	 *   escape: boolean,
	 *   trigger: string,
	 *   trickAttribute: string|string[],
	 *   aboutAttribute: string|string[],
	 *   defaultDetails: string[],
	 *   maskNodeId: string,
	 *   mask: boolean,
	 *   log: boolean,
	 *   onError: function(Error, Object): void
	 * }}
	 */
	const config = {
		// domain chứa component; null = dùng biến global defaultDomain nếu có, không thì địa chỉ trang hiện tại
		domain: null,
		// thư mục chứa các file component (.html), tương đối theo domain / trang hiện tại
		componentPath: 'components/',
		// true = cất component vào localStorage, lần sau không cần tải lại
		cache: true,
		// phiên bản cache; đổi giá trị này khi sửa component để bỏ bản cũ đã cất
		cacheVersion: '',
		// tiền tố key cache trong localStorage (key = tiền tố + phiên bản + URL đầy đủ của component)
		cachePrefix: 'rc-den:',
		// true = xoá \n và \t khỏi component trước khi cất
		minifyComponent: false,
		// true = mã hoá ký tự HTML trong dữ liệu trước khi đổ vào {{biến}}
		escape: false,
		// sự kiện kích hoạt Paw: 'click', 'mousedown', 'pointerdown'...
		// với mousedown / pointerdown chỉ nhận nút chuột chính
		trigger: 'click',
		// thuộc tính chỉ định tên Trick / Instinct, dò lần lượt theo thứ tự
		trickAttribute: ['data-rc-trick', 'comptTarget'],
		// thuộc tính mô tả hành động, dùng cho detail.about và bảng Mask
		aboutAttribute: ['data-rc-about', 'comptAbout'],
		// các thuộc tính (không phải data-*) luôn được dò và đưa vào detail của Trick dạng hàm
		defaultDetails: [],
		// id của node hiển thị bảng Mask khi rê chuột
		maskNodeId: 'rc-mask',
		// bật / tắt bảng Mask
		mask: true,
		// in log ra console
		log: false,
		// nơi nhận mọi lỗi của Trick, Instinct và Den: (error, info) => {...}
		// info = { type: 'trick' | 'instinct' | 'den', name, ... }
		onError: defaultOnError
	}

	/**
	 * Xử lý lỗi mặc định: in ra console.
	 * @param {Error} error - lỗi xảy ra
	 * @param {{type: string, name: string}} info - lỗi xảy ra ở đâu
	 */
	function defaultOnError(error, info) {
		console.error('[RC] ' + info.type + ' "' + info.name + '":', error)
	}

	/**
	 * Thay đổi cấu hình, chỉ ghi đè các khoá được truyền vào.
	 * Nếu đổi trigger khi Paw đang thức, sự kiện được gắn lại ngay.
	 * @param {Object} options - các khoá cấu hình cần thay đổi
	 * @returns {Object} cấu hình sau khi cập nhật
	 * @example RC.configure({ trigger: 'click', mask: false })
	 */
	function configure(options) {
		const before = config.trigger
		Object.assign(config, options || {})
		if (awake && config.trigger !== before) {
			sleep()
			wake()
		}
		return config
	}

	/* =====================================================================
	 * TIỆN ÍCH NỘI BỘ
	 * ===================================================================== */

	/**
	 * In log ra console khi config.log = true.
	 * @param {...*} args - nội dung cần in
	 */
	function log() {
		if (config.log) {
			console.log.apply(console, ['[RC]'].concat([].slice.call(arguments)))
		}
	}

	/**
	 * Báo 1 lỗi về config.onError. Lỗi trong chính onError cũng bị chặn lại,
	 * để không có lỗi nào lan ra làm dừng phần còn lại của thư viện.
	 * @param {*} error - lỗi xảy ra
	 * @param {{type: string, name: string}} info - lỗi xảy ra ở đâu
	 */
	function report(error, info) {
		try {
			;(config.onError || defaultOnError)(error, info)
		} catch (e) {
			console.error('[RC] onError:', e, 'khi xử lý:', error)
		}
	}

	/**
	 * Chạy 1 hàm trong vùng cách ly: lỗi đồng bộ và lỗi của Promise trả về
	 * đều được báo về onError thay vì lan ra ngoài.
	 * @param {Function} fn - hàm cần chạy
	 * @param {{type: string, name: string}} info - mô tả cho báo lỗi
	 */
	function guard(fn, info) {
		try {
			const result = fn()
			if (result && typeof result.then === 'function') {
				result.then(null, function (error) {
					report(error, info)
				})
			}
		} catch (error) {
			report(error, info)
		}
	}

	/**
	 * Kiểm tra object có khoá riêng (không tính khoá kế thừa).
	 * @param {Object} obj
	 * @param {string} key
	 * @returns {boolean}
	 */
	function has(obj, key) {
		return !!obj && Object.prototype.hasOwnProperty.call(obj, key)
	}

	/**
	 * Đưa 1 giá trị về dạng mảng.
	 * @param {*|Array} value
	 * @returns {Array}
	 */
	function toList(value) {
		return Array.isArray(value) ? value : [value]
	}

	/**
	 * Mã hoá các ký tự đặc biệt của HTML.
	 * @param {*} value
	 * @returns {string}
	 */
	function escapeHtml(value) {
		return String(value)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#39;')
	}

	/**
	 * Tạo địa chỉ file của component.
	 * @param {string} name - tên component
	 * @returns {string} URL đầy đủ tới file .html
	 */
	function denUrl(name) {
		let base = document.baseURI
		const domain = config.domain || (typeof defaultDomain !== 'undefined' ? defaultDomain : null)
		if (domain) base = domain.endsWith('/') ? domain : domain + '/'
		return new URL(config.componentPath + name + '.html', base).href
	}

	/**
	 * Tiền tố key cache của phiên bản hiện tại.
	 * @returns {string}
	 */
	function versionPrefix() {
		return config.cachePrefix + (config.cacheVersion ? config.cacheVersion + ':' : '')
	}

	/**
	 * Key cache của 1 component: tiền tố + phiên bản + URL đầy đủ. Dùng URL nên
	 * các dự án khác nhau trên cùng domain (ví dụ GitHub Pages) không đè cache nhau.
	 * @param {string} name - tên component
	 * @returns {string}
	 */
	function cacheKey(name) {
		return versionPrefix() + denUrl(name)
	}

	/** Phiên bản cache đã được dọn bản cũ. */
	let prunedVersion = null

	/**
	 * Xoá các component đã cất của phiên bản khác phiên bản hiện tại.
	 * Chỉ chạy 1 lần cho mỗi giá trị cacheVersion, và chỉ khi có đặt cacheVersion.
	 */
	function pruneDen() {
		if (!config.cacheVersion || prunedVersion === config.cacheVersion) return
		prunedVersion = config.cacheVersion
		const keep = versionPrefix()
		try {
			Object.keys(window.localStorage).forEach(function (k) {
				if (k.indexOf(config.cachePrefix) === 0 && k.indexOf(keep) !== 0) {
					window.localStorage.removeItem(k)
				}
			})
		} catch (e) {}
	}

	/**
	 * Đọc 1 giá trị trong localStorage.
	 * @param {string} key
	 * @returns {?string} giá trị, hoặc null nếu không có / localStorage bị chặn
	 */
	function cacheGet(key) {
		try {
			return window.localStorage.getItem(key)
		} catch (e) {
			return null
		}
	}

	/**
	 * Ghi 1 giá trị vào localStorage, bỏ qua nếu localStorage đầy hoặc bị chặn.
	 * @param {string} key
	 * @param {string} value
	 */
	function cacheSet(key, value) {
		try {
			window.localStorage.setItem(key, value)
		} catch (e) {}
	}

	/**
	 * Tìm node theo id, hoặc trả lại chính node nếu đã là Element.
	 * @param {string|Element} target
	 * @returns {?Element}
	 */
	function resolveNode(target) {
		return typeof target === 'string' ? document.getElementById(target) : target
	}

	/* =====================================================================
	 * PHẦN 1: DEN - HANG CHỨA COMPONENT
	 * ===================================================================== */

	/** Các component đang được tha về, tránh tải trùng khi gọi nhiều lần cùng lúc. */
	const foraging = {}

	/**
	 * "Rửa" template cùng dữ liệu: thay các chỗ {{khoá}} bằng data[khoá].
	 * Các {{khoá}} không có trong data được giữ nguyên.
	 * @param {string} template - chuỗi HTML chứa các {{khoá}}
	 * @param {Object} [data] - dữ liệu đổ vào template
	 * @param {boolean} [escape=config.escape] - true = mã hoá ký tự HTML trong dữ liệu
	 * @returns {string} HTML đã đổ dữ liệu
	 * @example RC.wash('<b>{{name}}</b>', { name: 'Bông' }) // '<b>Bông</b>'
	 */
	function wash(template, data, escape = config.escape) {
		if (!data) return template
		return template.replace(/\{\{([^{}]+)\}\}/g, function (match, key) {
			if (!has(data, key)) return match
			return escape ? escapeHtml(data[key]) : String(data[key])
		})
	}

	/**
	 * Tha template của component về: lấy trong hang (cache) nếu có, nếu không thì
	 * tải từ server (domain + componentPath + name + '.html') rồi cất vào hang.
	 * @param {string} name - tên component (tên file không có .html)
	 * @returns {Promise<string>} template HTML của component
	 * @example RC.forage('user-card').then((html) => console.log(html))
	 */
	function forage(name) {
		const url = denUrl(name)
		const key = cacheKey(name)
		if (config.cache) {
			pruneDen()
			const cached = cacheGet(key)
			if (cached !== null) return Promise.resolve(cached)
		}
		if (foraging[url]) return foraging[url]

		foraging[url] = fetch(url)
			.then(function (response) {
				if (!response.ok) {
					throw new Error('không tha được component ' + name + ' (' + response.status + ')')
				}
				return response.text()
			})
			.then(function (html) {
				if (config.minifyComponent) {
					html = html.replaceAll('\n', '').replaceAll('\t', '')
				}
				if (config.cache) cacheSet(key, html)
				return html
			})
			.finally(function () {
				delete foraging[url]
			})
		return foraging[url]
	}

	/**
	 * Hàng đợi chèn của từng node đích. Các component được tải song song nhưng
	 * luôn được chèn vào cùng 1 đích theo đúng thứ tự gọi drop / swap.
	 * @type {Map<string|Element, Promise>}
	 */
	const lanes = new Map()

	/**
	 * Tha component về, rửa cùng dữ liệu rồi chèn vào node đích theo thứ tự gọi.
	 * @param {string} name - tên component
	 * @param {string|Element} target - id hoặc node cha nơi chứa component
	 * @param {Object} [data] - dữ liệu đổ vào component
	 * @param {InsertPosition} mode - vị trí chèn
	 * @param {boolean} replace - true = dọn trống node đích ngay trước khi chèn
	 * @returns {Promise<Element>} node đích; bị reject nếu lỗi (lỗi cũng được báo về onError)
	 */
	function place(name, target, data, mode, replace) {
		let template
		try {
			template = forage(name)
		} catch (error) {
			template = Promise.reject(error)
		}
		const before = lanes.get(target) || Promise.resolve()

		const job = before
			.then(function () {
				return template
			})
			.then(function (html) {
				const node = resolveNode(target)
				if (!node) {
					throw new Error('không tìm thấy node ' + target + ' cho component ' + name)
				}
				if (replace) node.replaceChildren()
				node.insertAdjacentHTML(mode, wash(html, data))
				log('drop:', name, '->', target)
				return node
			})
			.catch(function (error) {
				report(error, { type: 'den', name: name, target: target })
				throw error
			})

		const tail = job.catch(function () {})
		lanes.set(target, tail)
		tail.then(function () {
			if (lanes.get(target) === tail) lanes.delete(target)
		})
		return job
	}

	/**
	 * Thả component vào UI.
	 * @param {string} name - tên component
	 * @param {string|Element} target - id hoặc node cha nơi chứa component
	 * @param {Object} [data] - dữ liệu đổ vào các {{khoá}} của component
	 * @param {InsertPosition} [mode='beforeend'] - 'beforeend' thêm vào cuối, 'afterbegin' thêm vào đầu
	 * @returns {Promise<Element>} node đích sau khi thêm; bị reject nếu lỗi
	 * @example RC.drop('user-card', 'list', { name: 'Bông' })
	 */
	function drop(name, target, data, mode = 'beforeend') {
		return place(name, target, data, mode, false)
	}

	/**
	 * Dọn trống node đích rồi thả component vào. Node chỉ bị dọn khi component
	 * đã sẵn sàng, nên giao diện không bị trống trong lúc chờ tải.
	 * @param {string} name - tên component
	 * @param {string|Element} target - id hoặc node cha nơi chứa component
	 * @param {Object} [data] - dữ liệu đổ vào các {{khoá}} của component
	 * @param {InsertPosition} [mode='beforeend'] - vị trí chèn
	 * @returns {Promise<Element>} node đích sau khi thêm; bị reject nếu lỗi
	 * @example RC.swap('user-card', 'list', { name: 'Mochi' })
	 */
	function swap(name, target, data, mode = 'beforeend') {
		return place(name, target, data, mode, true)
	}

	/**
	 * Dọn hang: xoá component đã cất trong localStorage.
	 * @param {string} [name] - tên component cần xoá; bỏ trống để dọn cả hang
	 * @example RC.cleanDen()            // dọn cả hang
	 * @example RC.cleanDen('user-card') // chỉ bỏ 1 component
	 */
	function cleanDen(name) {
		try {
			if (name) return window.localStorage.removeItem(cacheKey(name))
			Object.keys(window.localStorage)
				.filter(function (k) {
					return k.indexOf(config.cachePrefix) === 0
				})
				.forEach(function (k) {
					window.localStorage.removeItem(k)
				})
		} catch (e) {}
	}

	/* =====================================================================
	 * PHẦN 2: PAW - BÀN CHÂN NHẠY BÉN
	 * ===================================================================== */

	/** Tricks / Instincts đăng ký qua RC.trick() / RC.instinct(). */
	const registry = { tricks: {}, instincts: {} }

	/**
	 * Dạy gấu mèo 1 Trick (mánh khoé): hành động chính khi node có data-rc-trick được bấm.
	 * @param {string|Object} name - tên Trick, trùng với giá trị data-rc-trick;
	 *   hoặc object { tên: trick, ... } để dạy nhiều Trick cùng lúc
	 * @param {Function|{details: Object, enforce: Function}} [fn] - hàm (detail, event),
	 *   hoặc object { details, enforce } để chỉ định đúng các thuộc tính cần dò
	 * @example RC.trick('openChat', (detail) => console.log(detail.userId))
	 * @example RC.trick({ open: openFn, close: closeFn })
	 */
	function trick(name, fn) {
		if (typeof name === 'object') return Object.assign(registry.tricks, name)
		registry.tricks[name] = fn
	}

	/**
	 * Gắn 1 Instinct (bản năng): hàm không tham số, luôn chạy trước Trick cùng tên.
	 * @param {string|Object} name - tên Instinct, hoặc object { tên: hàm, ... }
	 * @param {Function} [fn] - hàm không tham số
	 * @example RC.instinct('openChat', () => console.log('vểnh tai'))
	 */
	function instinct(name, fn) {
		if (typeof name === 'object') return Object.assign(registry.instincts, name)
		registry.instincts[name] = fn
	}

	/**
	 * Tìm Trick theo tên: ưu tiên bản dạy qua RC.trick(), sau đó tới biến
	 * global Tricks, cuối cùng là Spells (tên cũ).
	 * @param {string} name
	 * @returns {Function|Object|undefined}
	 */
	function findTrick(name) {
		if (has(registry.tricks, name)) return registry.tricks[name]
		if (typeof Tricks !== 'undefined' && has(Tricks, name)) return Tricks[name]
		if (typeof Spells !== 'undefined' && has(Spells, name)) return Spells[name]
	}

	/**
	 * Tìm Instinct theo tên: ưu tiên bản gắn qua RC.instinct(), sau đó tới biến
	 * global Instincts, cuối cùng là Mantras (tên cũ).
	 * @param {string} name
	 * @returns {Function|undefined}
	 */
	function findInstinct(name) {
		if (has(registry.instincts, name)) return registry.instincts[name]
		if (typeof Instincts !== 'undefined' && has(Instincts, name)) return Instincts[name]
		if (typeof Mantras !== 'undefined' && has(Mantras, name)) return Mantras[name]
	}

	/**
	 * Leo từ node ngược lên các node cha (dừng trước body) tìm node đầu tiên
	 * có 1 trong các thuộc tính cần tìm.
	 * @param {Element} node - node bắt đầu leo
	 * @param {string|string[]} attr - tên thuộc tính, hoặc danh sách tên dò theo thứ tự
	 * @returns {?{node: Element, value: string}} node tìm được và giá trị thuộc tính
	 */
	function climbTo(node, attr) {
		const names = toList(attr)
		let n = node
		while (n && n !== document.body && n.nodeType === 1) {
			for (let i = 0; i < names.length; i++) {
				const value = n.getAttribute(names[i])
				if (value) return { node: n, value: value }
			}
			n = n.parentNode
		}
		return null
	}

	/**
	 * Leo cây DOM lấy giá trị 1 thuộc tính, tính từ node ngược lên các node cha.
	 * @param {Element} node - node bắt đầu leo
	 * @param {string|string[]} attr - tên thuộc tính, hoặc danh sách tên dò theo thứ tự
	 * @returns {string} giá trị tìm được đầu tiên, hoặc 'n/a' nếu không có
	 * @example RC.climb(event.target, 'data-user-id')
	 */
	function climb(node, attr) {
		const hit = climbTo(node, attr)
		return hit ? hit.value : 'n/a'
	}

	/**
	 * Gom mọi thuộc tính data-* (trừ data-rc-*) từ node ngược lên tới body.
	 * Tên được đổi sang camelCase như element.dataset; node gần hơn được ưu tiên.
	 * @param {Element} node - node bắt đầu gom
	 * @param {Object} into - object nhận kết quả, khoá đã có không bị ghi đè
	 * @returns {Object} chính object into
	 */
	function gatherData(node, into) {
		let n = node
		while (n && n !== document.body && n.nodeType === 1) {
			const set = n.dataset || {}
			Object.keys(set).forEach(function (key) {
				if (/^rc[A-Z]/.test(key)) return
				if (!has(into, key)) into[key] = set[key]
			})
			n = n.parentNode
		}
		return into
	}

	/**
	 * Bàn chân: xử lý sự kiện kích hoạt (config.trigger). Lấy tên hành động từ
	 * data-rc-trick gần nhất, gọi Instinct (nếu có) rồi Trick (nếu có) cùng tên.
	 *   - Trick dạng hàm nhận (detail, event), detail gồm about, các thuộc tính
	 *     trong config.defaultDetails và mọi data-* trên đường leo
	 *   - Trick dạng { details, enforce } nhận detail gồm đúng các thuộc tính
	 *     khai báo trong details (tên thuộc tính đầy đủ, ví dụ 'data-user-id')
	 * Thuộc tính không tìm thấy có giá trị 'n/a'.
	 * Instinct và Trick chạy trong vùng cách ly: lỗi của Instinct không chặn Trick,
	 * lỗi của Trick không ảnh hưởng Trick khác; mọi lỗi được báo về onError.
	 * Với mousedown / pointerdown, chỉ nút chuột chính mới kích hoạt.
	 * @param {Event} e
	 */
	function paw(e) {
		if (e.type !== 'click' && typeof e.button === 'number' && e.button !== 0) return
		const node = e.target
		const hit = climbTo(node, config.trickAttribute)
		if (!hit) return
		e.stopPropagation()

		const name = hit.value
		const trickFn = findTrick(name)
		const instinctFn = findInstinct(name)

		let detail = {}
		if (trickFn && typeof trickFn === 'object' && trickFn.details) {
			Object.keys(trickFn.details).forEach(function (attr) {
				detail[attr] = climb(node, attr)
			})
		} else {
			detail.about = climb(node, config.aboutAttribute).replace(/[\n\t]/g, '')
			config.defaultDetails.forEach(function (attr) {
				detail[attr] = climb(node, attr)
			})
			gatherData(node, detail)
		}

		log('paw:', name, detail)

		if (typeof instinctFn === 'function') {
			guard(instinctFn, { type: 'instinct', name: name, event: e })
		}
		if (typeof trickFn === 'function') {
			guard(function () {
				return trickFn(detail, e)
			}, { type: 'trick', name: name, detail: detail, event: e })
		} else if (trickFn && typeof trickFn.enforce === 'function') {
			guard(function () {
				return trickFn.enforce(detail, e)
			}, { type: 'trick', name: name, detail: detail, event: e })
		}
	}

	/**
	 * Mặt nạ: xử lý sự kiện mousemove, hiển thị bảng thông tin (about, tên Trick,
	 * thẻ, vị trí, kích thước, toạ độ chuột) của node dưới con trỏ.
	 * Chỉ chạy khi config.mask = true và trang có node #config.maskNodeId.
	 * @param {MouseEvent} event
	 */
	function mask(event) {
		if (!config.mask) return
		const panel = document.getElementById(config.maskNodeId)
		if (!panel) return
		const node = event.target
		if (!node || node.nodeType !== 1) return

		panel.innerText =
			climb(node, config.aboutAttribute) +
			'\n-------------\n' +
			climb(node, config.trickAttribute) +
			'\n' +
			node.tagName +
			' : ' +
			node.offsetTop +
			' , ' +
			node.offsetLeft +
			'\nB x H : ' +
			node.offsetWidth +
			'x' +
			node.offsetHeight +
			'\nX,Y : ' +
			event.pageX +
			' , ' +
			event.pageY
		panel.style.top = event.pageY + 30 + 'px'
		panel.style.left = event.pageX + 30 + 'px'
	}

	let awake = false
	let boundTrigger = null

	/**
	 * Đánh thức gấu mèo: gắn Paw vào sự kiện config.trigger và Mask vào mousemove.
	 * Được gọi tự động khi nạp thư viện.
	 */
	function wake() {
		if (awake) return
		boundTrigger = config.trigger
		document.addEventListener(boundTrigger, paw)
		document.addEventListener('mousemove', mask)
		awake = true
	}

	/**
	 * Cho gấu mèo đi ngủ: gỡ Paw và Mask khỏi document.
	 */
	function sleep() {
		if (!awake) return
		document.removeEventListener(boundTrigger, paw)
		document.removeEventListener('mousemove', mask)
		awake = false
	}

	/* =====================================================================
	 * XUẤT RA NGOÀI
	 * ===================================================================== */

	const RC = {
		version: VERSION,
		config: config,
		configure: configure,

		// Den
		forage: forage,
		wash: wash,
		drop: drop,
		swap: swap,
		cleanDen: cleanDen,

		// Paw
		trick: trick,
		instinct: instinct,
		climb: climb,
		paw: paw,
		mask: mask,
		wake: wake,
		sleep: sleep,

		// tên cũ, giữ để code cũ vẫn chạy
		loadComponent: forage,
		render: wash,
		addComponent: drop,
		fetchComponent: swap,
		clearComponentCache: cleanDen,
		spell: trick,
		mantra: instinct,
		observation: climb,
		invoke: paw,
		inspect: mask,
		start: wake,
		stop: sleep
	}

	window.RC = RC
	window.RaccoonPiece = RC
	// hàm global theo tên cũ
	window.addComponent = drop
	window.fetchComponent = swap
	window.observation = climb
	window.invoke = paw

	wake()
})(window, document)
