/*
 * RACCOON PIECE 🦝 v2.0.0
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
 *   RC.drop('user-card', 'list', [{ name: 'A' }, { name: 'B' }]) // mảng: thả lần lượt từng phần tử
 *   // template: {{name}} được mã hoá HTML (an toàn), {{{html}}} chèn nguyên HTML,
 *   // {{user.name}} lấy dữ liệu lồng nhau
 *
 *   // PAW: khai báo hành động trong HTML
 *   <div data-rc-trick="openChat" data-rc-about="Mở chat" data-user-id="u1">
 *     <span>bấm vào đây</span>
 *   </div>
 *
 *   // Instinct: hàm không tham số, luôn chạy trước Trick cùng tên
 *   RC.instinct('openChat', () => {...})
 *   // Trick dạng hàm: nhận detail gồm about + mọi data-* trên đường leo
 *   // thuộc tính không tìm thấy thì không có trong detail (undefined)
 *   const off = RC.trick('openChat', (detail, event) => console.log(detail.userId))
 *   off()                 // gỡ Trick vừa dạy
 *   RC.forget('openChat') // hoặc quên hẳn Trick và Instinct theo tên
 *   // Trick dạng object: chỉ nhận đúng các thuộc tính khai báo trong details
 *   RC.trick('openChat', { details: { 'data-user-id': '' }, enforce: (d) => {...} })
 *
 *   // lỗi trong Trick / Instinct / Den không làm dừng các phần khác, chỉ được báo về onError
 *   RC.configure({ onError: (error, info) => console.warn(info.type, info.name, error) })
 *
 *   // Trick trên <div>, <span> tự nhận tabindex + role="button" để dùng được bằng Enter / Space
 *
 *   // cấu hình
 *   RC.configure({ componentPath: 'views/', mask: true })
 *
 *   // chạy code viết cho bản 1.x: tạo lại các hàm global và nhận comptTarget / comptAbout
 *   RC.legacy()
 * ------------------------------------------------------------------------
 */
/* global Tricks, Instincts, Spells, Mantras, defaultDomain, module */
;(function (window, document) {
	'use strict'

	// thư viện chỉ chạy trên trình duyệt
	if (!window || !document) return

	const VERSION = '2.0.0'

	/* =====================================================================
	 * CẤU HÌNH
	 * ===================================================================== */

	/**
	 * Cấu hình của thư viện, thay đổi qua RC.configure().
	 * @type {{
	 *   domain: ?string,
	 *   componentPath: string,
	 *   cache: 'memory'|'local'|boolean,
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
	 *   timeout: number,
	 *   keyboard: boolean,
	 *   onError: function(Error, Object): void
	 * }}
	 */
	const config = {
		// domain chứa component; null = dùng biến global defaultDomain nếu có, không thì địa chỉ trang hiện tại
		// component chỉ được tải từ đúng domain này, URL trỏ ra ngoài sẽ bị chặn
		domain: null,
		// thư mục chứa các file component (.html), tương đối theo domain / trang hiện tại
		componentPath: 'components/',
		// nơi cất component đã tải:
		//   'memory' = giữ trong bộ nhớ của trang, tải lại khi mở trang mới (trình duyệt tự cache theo HTTP)
		//   'local'  = cất vào localStorage, dùng lại giữa các lần mở trang; nhớ đổi cacheVersion khi sửa component
		//   false    = không cất, lần nào cũng tải
		cache: 'memory',
		// phiên bản cache 'local'; đổi giá trị này khi sửa component để bỏ bản cũ đã cất
		cacheVersion: '',
		// tiền tố key cache trong localStorage (key = tiền tố + phiên bản + URL đầy đủ của component)
		cachePrefix: 'rc-den:',
		// true = xoá \n và \t khỏi component trước khi cất
		minifyComponent: false,
		// true = mã hoá ký tự HTML trong dữ liệu đổ vào {{khoá}}; {{{khoá}}} luôn chèn nguyên HTML
		escape: true,
		// sự kiện kích hoạt Paw: 'click', 'mousedown', 'pointerdown'...
		// với mousedown / pointerdown chỉ nhận nút chuột chính
		trigger: 'click',
		// thuộc tính chỉ định tên Trick / Instinct (một tên, hoặc mảng tên dò theo thứ tự)
		trickAttribute: 'data-rc-trick',
		// thuộc tính mô tả hành động, dùng cho detail.about và bảng Mask
		aboutAttribute: 'data-rc-about',
		// các thuộc tính (không phải data-*) luôn được dò và đưa vào detail của Trick dạng hàm
		defaultDetails: [],
		// id của node hiển thị bảng Mask khi rê chuột
		maskNodeId: 'rc-mask',
		// bật / tắt bảng Mask (công cụ gỡ lỗi)
		mask: false,
		// in log ra console
		log: false,
		// thời gian tối đa (ms) để tải 1 component, quá thì báo lỗi; 0 = chờ mãi
		timeout: 10000,
		// true = Trick đặt trên thẻ không bấm được bằng bàn phím (div, span...) được thêm
		// tabindex="0", role="button", và kích hoạt được bằng Enter / Space
		keyboard: true,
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
	 * Nếu đổi trigger hoặc mask khi Paw đang thức, sự kiện được gắn lại ngay.
	 * @param {Object} options - các khoá cấu hình cần thay đổi
	 * @returns {Object} cấu hình sau khi cập nhật
	 * @example RC.configure({ trigger: 'click', mask: false })
	 */
	function configure(options) {
		Object.assign(config, options || {})
		if (awake && (config.trigger !== bound.trigger || !!config.mask !== bound.mask)) {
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
	 * Tạo địa chỉ file của component. Chỉ cho phép URL thuộc đúng domain được phép
	 * (config.domain, defaultDomain, hoặc domain của trang), để tên component lấy từ
	 * dữ liệu người dùng như '//evil.com/x' không thể kéo HTML lạ vào trang.
	 * @param {string} name - tên component
	 * @returns {string} URL đầy đủ tới file .html
	 * @throws {Error} khi URL trỏ ra ngoài domain được phép
	 */
	function denUrl(name) {
		let base = document.baseURI
		const domain = config.domain || (typeof defaultDomain !== 'undefined' ? defaultDomain : null)
		if (domain) base = domain.endsWith('/') ? domain : domain + '/'
		const url = new URL(config.componentPath + name + '.html', base)
		const allowed = new URL(base).origin
		if (url.origin !== allowed) {
			throw new Error('component "' + name + '" trỏ ra ngoài ' + allowed + ', đã chặn')
		}
		return url.href
	}

	/**
	 * Tải 1 URL, báo lỗi nếu quá config.timeout mà chưa có phản hồi.
	 * @param {string} url
	 * @returns {Promise<Response>}
	 */
	function fetchWithTimeout(url) {
		if (!config.timeout || typeof AbortController === 'undefined') return fetch(url)
		const controller = new AbortController()
		const timer = setTimeout(function () {
			controller.abort()
		}, config.timeout)
		return fetch(url, { signal: controller.signal })
			.catch(function (error) {
				if (controller.signal.aborted) {
					throw new Error('quá ' + config.timeout + 'ms vẫn chưa tải xong ' + url)
				}
				throw error
			})
			.finally(function () {
				clearTimeout(timer)
			})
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
	 * @param {string} url - URL đầy đủ của component
	 * @returns {string}
	 */
	function cacheKey(url) {
		return versionPrefix() + url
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

	/** Hang trong bộ nhớ (cache: 'memory'): URL -> template. */
	const memory = new Map()

	/**
	 * Kiểu cất component đang dùng.
	 * @returns {'memory'|'local'|false} true được hiểu là 'local' như ở bản 1.x
	 */
	function cacheMode() {
		if (config.cache === true) return 'local'
		return config.cache === 'local' || config.cache === 'memory' ? config.cache : false
	}

	/** Đánh dấu khoá không có trong dữ liệu. */
	const MISSING = {}

	/**
	 * Lấy giá trị theo khoá, hỗ trợ khoá lồng nhau dạng 'user.name'.
	 * @param {Object} data - dữ liệu
	 * @param {string} key - khoá, hoặc đường dẫn khoá nối bằng dấu chấm
	 * @returns {*} giá trị, hoặc MISSING nếu không có
	 */
	function pick(data, key) {
		if (has(data, key)) return data[key]
		const parts = key.split('.')
		let value = data
		for (let i = 0; i < parts.length; i++) {
			if (value === null || typeof value !== 'object' || !has(value, parts[i])) return MISSING
			value = value[parts[i]]
		}
		return value
	}

	/**
	 * "Rửa" template cùng dữ liệu: thay các chỗ {{khoá}} bằng data[khoá].
	 *   - {{khoá}}: mã hoá ký tự HTML (khi escape = true, mặc định)
	 *   - {{{khoá}}}: chèn nguyên HTML, chỉ dùng với dữ liệu bạn tin tưởng
	 * Hỗ trợ khoá lồng nhau {{user.name}}. Giá trị null / undefined thành chuỗi rỗng.
	 * Các khoá không có trong data được giữ nguyên.
	 * @param {string} template - chuỗi HTML chứa các {{khoá}}
	 * @param {Object} [data] - dữ liệu đổ vào template
	 * @param {boolean} [escape=config.escape] - true = mã hoá ký tự HTML trong {{khoá}}
	 * @returns {string} HTML đã đổ dữ liệu
	 * @example RC.wash('<b>{{name}}</b>', { name: 'Bông' }) // '<b>Bông</b>'
	 * @example RC.wash('{{user.name}}', { user: { name: 'Mochi' } }) // 'Mochi'
	 * @example RC.wash('{{{icon}}}', { icon: '<i>🦝</i>' }) // '<i>🦝</i>'
	 */
	function wash(template, data, escape = config.escape) {
		if (!data) return template
		return template.replace(/\{\{\{([^{}]+)\}\}\}|\{\{([^{}]+)\}\}/g, function (match, raw, key) {
			const value = pick(data, (raw !== undefined ? raw : key).trim())
			if (value === MISSING) return match
			const text = value === null || value === undefined ? '' : String(value)
			return raw === undefined && escape ? escapeHtml(text) : text
		})
	}

	/**
	 * Tha template của component về: lấy trong hang (bộ nhớ hoặc localStorage, theo
	 * config.cache) nếu có, nếu không thì tải từ server (domain + componentPath +
	 * name + '.html') rồi cất vào hang.
	 * @param {string} name - tên component (tên file không có .html)
	 * @returns {Promise<string>} template HTML của component
	 * @example RC.forage('user-card').then((html) => console.log(html))
	 */
	function forage(name) {
		let url
		try {
			url = denUrl(name)
		} catch (error) {
			return Promise.reject(error)
		}
		const key = cacheKey(url)
		const mode = cacheMode()
		if (mode === 'memory' && memory.has(url)) return Promise.resolve(memory.get(url))
		if (mode === 'local') {
			pruneDen()
			const cached = cacheGet(key)
			if (cached !== null) return Promise.resolve(cached)
		}
		if (foraging[url]) return foraging[url]

		foraging[url] = fetchWithTimeout(url)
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
				if (mode === 'memory') memory.set(url, html)
				if (mode === 'local') cacheSet(key, html)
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
	 * @param {Object|Object[]} [data] - dữ liệu đổ vào component; mảng = mỗi phần tử 1 bản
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
				const content = Array.isArray(data)
					? data
							.map(function (item) {
								return wash(html, item)
							})
							.join('')
					: wash(html, data)
				node.insertAdjacentHTML(mode, content)
				befriend(node)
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
	 * @param {Object|Object[]} [data] - dữ liệu đổ vào các {{khoá}}; mảng = thả lần lượt từng phần tử
	 * @param {InsertPosition} [mode='beforeend'] - 'beforeend' thêm vào cuối, 'afterbegin' thêm vào đầu
	 * @returns {Promise<Element>} node đích sau khi thêm; bị reject nếu lỗi
	 * @example RC.drop('user-card', 'list', { name: 'Bông' })
	 * @example RC.drop('user-card', 'list', [{ name: 'Bông' }, { name: 'Mochi' }])
	 */
	function drop(name, target, data, mode = 'beforeend') {
		return place(name, target, data, mode, false)
	}

	/**
	 * Dọn trống node đích rồi thả component vào. Node chỉ bị dọn khi component
	 * đã sẵn sàng, nên giao diện không bị trống trong lúc chờ tải.
	 * @param {string} name - tên component
	 * @param {string|Element} target - id hoặc node cha nơi chứa component
	 * @param {Object|Object[]} [data] - dữ liệu đổ vào các {{khoá}}; mảng = thả lần lượt từng phần tử
	 * @param {InsertPosition} [mode='beforeend'] - vị trí chèn
	 * @returns {Promise<Element>} node đích sau khi thêm; bị reject nếu lỗi
	 * @example RC.swap('user-card', 'list', { name: 'Mochi' })
	 */
	function swap(name, target, data, mode = 'beforeend') {
		return place(name, target, data, mode, true)
	}

	/**
	 * Dọn hang: xoá component đã cất (cả trong bộ nhớ lẫn localStorage).
	 * @param {string} [name] - tên component cần xoá; bỏ trống để dọn cả hang
	 * @example RC.cleanDen()            // dọn cả hang
	 * @example RC.cleanDen('user-card') // chỉ bỏ 1 component
	 */
	function cleanDen(name) {
		try {
			if (name) {
				const url = denUrl(name)
				memory.delete(url)
				return window.localStorage.removeItem(cacheKey(url))
			}
			memory.clear()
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
	 * @returns {Function} hàm off() để gỡ Trick vừa dạy
	 * @example const off = RC.trick('openChat', (detail) => console.log(detail.userId))
	 * @example RC.trick({ open: openFn, close: closeFn })
	 */
	function trick(name, fn) {
		return learn(registry.tricks, name, fn, 'Trick')
	}

	/**
	 * Gắn 1 Instinct (bản năng): hàm không tham số, luôn chạy trước Trick cùng tên.
	 * @param {string|Object} name - tên Instinct, hoặc object { tên: hàm, ... }
	 * @param {Function} [fn] - hàm không tham số
	 * @returns {Function} hàm off() để gỡ Instinct vừa gắn
	 * @example RC.instinct('openChat', () => console.log('vểnh tai'))
	 */
	function instinct(name, fn) {
		return learn(registry.instincts, name, fn, 'Instinct')
	}

	/**
	 * Ghi 1 hàm vào sổ (Trick hoặc Instinct). Cảnh báo khi tên đã có hàm khác.
	 * @param {Object} book - registry.tricks hoặc registry.instincts
	 * @param {string|Object} name - tên, hoặc object { tên: hàm, ... }
	 * @param {*} fn - hàm hoặc object Trick
	 * @param {string} kind - 'Trick' hoặc 'Instinct', dùng cho cảnh báo
	 * @returns {Function} hàm off() để gỡ những gì vừa ghi
	 */
	function learn(book, name, fn, kind) {
		if (name && typeof name === 'object') {
			const offs = Object.keys(name).map(function (key) {
				return learn(book, key, name[key], kind)
			})
			return function off() {
				offs.forEach(function (o) {
					o()
				})
			}
		}
		if (has(book, name) && book[name] !== fn) {
			console.warn('[RC] ' + kind + ' "' + name + '" đã có, bản mới sẽ thay bản cũ')
		}
		book[name] = fn
		return function off() {
			if (book[name] === fn) delete book[name]
		}
	}

	/**
	 * Quên hẳn 1 tên: gỡ cả Trick và Instinct đã đăng ký qua RC.trick() / RC.instinct().
	 * @param {string} name - tên cần quên
	 * @example RC.forget('openChat')
	 */
	function forget(name) {
		delete registry.tricks[name]
		delete registry.instincts[name]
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
	 * Node cha của 1 node; nếu đang ở gốc Shadow DOM thì trả về phần tử chủ (host).
	 * @param {Node} node
	 * @returns {?Node}
	 */
	function parentOf(node) {
		const parent = node.parentNode
		return parent && parent.nodeType === 11 && parent.host ? parent.host : parent
	}

	/**
	 * Node bắt đầu leo của 1 sự kiện: node thật sự được bấm, kể cả khi nó nằm
	 * trong Shadow DOM (event.target khi đó chỉ là phần tử chủ).
	 * @param {Event} event
	 * @returns {?Element}
	 */
	function startNode(event) {
		const path = typeof event.composedPath === 'function' ? event.composedPath() : []
		let node = path[0] || event.target
		if (node && node.nodeType === 3) node = node.parentNode
		return node
	}

	/**
	 * Leo từ node ngược lên các node cha (tới hết body, đi xuyên Shadow DOM)
	 * tìm node đầu tiên có 1 trong các thuộc tính cần tìm.
	 * @param {Element} node - node bắt đầu leo
	 * @param {string|string[]} attr - tên thuộc tính, hoặc danh sách tên dò theo thứ tự
	 * @returns {?{node: Element, value: string}} node tìm được và giá trị thuộc tính
	 */
	function climbTo(node, attr) {
		const names = toList(attr)
		let n = node
		while (n && n.nodeType === 1 && n !== document.documentElement) {
			for (let i = 0; i < names.length; i++) {
				const value = n.getAttribute(names[i])
				if (value) return { node: n, value: value }
			}
			n = parentOf(n)
		}
		return null
	}

	/**
	 * Leo cây DOM lấy giá trị 1 thuộc tính, tính từ node ngược lên các node cha.
	 * @param {Element} node - node bắt đầu leo
	 * @param {string|string[]} attr - tên thuộc tính, hoặc danh sách tên dò theo thứ tự
	 * @returns {?string} giá trị tìm được đầu tiên, hoặc null nếu không có
	 * @example RC.climb(event.target, 'data-user-id')
	 */
	function climb(node, attr) {
		const hit = climbTo(node, attr)
		return hit ? hit.value : null
	}

	/**
	 * Bản cũ của climb: trả về 'n/a' thay cho null, giữ để code cũ vẫn chạy.
	 * @param {Element} node
	 * @param {string|string[]} attr
	 * @returns {string}
	 */
	function observation(node, attr) {
		const value = climb(node, attr)
		return value === null ? 'n/a' : value
	}

	/**
	 * Gom mọi thuộc tính data-* (trừ data-rc-*) từ node ngược lên hết body.
	 * Tên được đổi sang camelCase như element.dataset; node gần hơn được ưu tiên.
	 * @param {Element} node - node bắt đầu gom
	 * @param {Object} into - object nhận kết quả, khoá đã có không bị ghi đè
	 * @returns {Object} chính object into
	 */
	function gatherData(node, into) {
		let n = node
		while (n && n.nodeType === 1 && n !== document.documentElement) {
			const set = n.dataset || {}
			Object.keys(set).forEach(function (key) {
				if (/^rc[A-Z]/.test(key)) return
				if (!has(into, key)) into[key] = set[key]
			})
			n = parentOf(n)
		}
		return into
	}

	/**
	 * Giúp các Trick đặt trên thẻ không bấm được bằng bàn phím (div, span...) dùng được
	 * với bàn phím: thêm tabindex="0" và role="button" nếu chưa có.
	 * Chạy khi nạp trang và sau mỗi lần drop / swap. Tắt bằng config.keyboard = false.
	 * @param {Element} root - vùng cần xử lý
	 */
	function befriend(root) {
		if (!config.keyboard || !root || typeof root.querySelectorAll !== 'function') return
		const selector = toList(config.trickAttribute)
			.map(function (attr) {
				return '[' + attr + ']'
			})
			.join(',')
		root.querySelectorAll(selector).forEach(function (el) {
			if (el.tabIndex >= 0 || el.hasAttribute('tabindex') || el.isContentEditable) return
			el.setAttribute('tabindex', '0')
			if (!el.hasAttribute('role')) el.setAttribute('role', 'button')
		})
	}

	/** Xử lý toàn trang (gọi khi trang đã sẵn sàng). */
	function befriendPage() {
		befriend(document.body)
	}

	/**
	 * Bàn chân cho bàn phím: Enter / Space trên phần tử đang được chọn (focus) có
	 * data-rc-trick sẽ kích hoạt Trick như khi bấm chuột. Bỏ qua ô nhập liệu, và bỏ qua
	 * button / a / summary khi trigger là click vì trình duyệt đã tự phát sự kiện click.
	 * @param {KeyboardEvent} e
	 */
	function pawKey(e) {
		if (!config.keyboard || (e.key !== 'Enter' && e.key !== ' ')) return
		if (e.defaultPrevented || e.repeat || e.isComposing) return
		const node = startNode(e)
		if (!node || node.nodeType !== 1 || node.isContentEditable) return
		if (/^(INPUT|SELECT|TEXTAREA)$/.test(node.tagName)) return
		if (config.trigger === 'click' && /^(BUTTON|A|SUMMARY)$/.test(node.tagName)) return
		const own = toList(config.trickAttribute).some(function (attr) {
			return node.getAttribute(attr)
		})
		if (!own) return
		e.preventDefault()
		paw(e)
	}

	/**
	 * Bàn chân: xử lý sự kiện kích hoạt (config.trigger). Lấy tên hành động từ
	 * data-rc-trick gần nhất, gọi Instinct (nếu có) rồi Trick (nếu có) cùng tên.
	 *   - Trick dạng hàm nhận (detail, event), detail gồm about, các thuộc tính
	 *     trong config.defaultDetails và mọi data-* trên đường leo
	 *   - Trick dạng { details, enforce } nhận detail gồm đúng các thuộc tính
	 *     khai báo trong details (tên thuộc tính đầy đủ, ví dụ 'data-user-id')
	 * Thuộc tính không tìm thấy thì không có trong detail (undefined).
	 * Hoạt động cả với node nằm trong Shadow DOM (mode 'open').
	 * Instinct và Trick chạy trong vùng cách ly: lỗi của Instinct không chặn Trick,
	 * lỗi của Trick không ảnh hưởng Trick khác; mọi lỗi được báo về onError.
	 * Với mousedown / pointerdown, chỉ nút chuột chính mới kích hoạt.
	 * @param {Event} e
	 */
	function paw(e) {
		if (e.type !== 'click' && typeof e.button === 'number' && e.button !== 0) return
		const node = startNode(e)
		const hit = climbTo(node, config.trickAttribute)
		if (!hit) return

		const name = hit.value
		const trickFn = findTrick(name)
		const instinctFn = findInstinct(name)

		let detail = {}
		if (trickFn && typeof trickFn === 'object' && trickFn.details) {
			Object.keys(trickFn.details).forEach(function (attr) {
				const value = climb(node, attr)
				if (value !== null) detail[attr] = value
			})
		} else {
			const about = climb(node, config.aboutAttribute)
			if (about !== null) detail.about = about.replace(/[\n\t]/g, '')
			config.defaultDetails.forEach(function (attr) {
				const value = climb(node, attr)
				if (value !== null) detail[attr] = value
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
	 * Chỉ được gắn khi config.mask = true, và chỉ hiện khi trang có node #config.maskNodeId.
	 * @param {MouseEvent} event
	 */
	function mask(event) {
		if (!config.mask) return
		const panel = document.getElementById(config.maskNodeId)
		if (!panel) return
		const node = startNode(event)
		if (!node || node.nodeType !== 1) return

		panel.innerText =
			(climb(node, config.aboutAttribute) || '-') +
			'\n-------------\n' +
			(climb(node, config.trickAttribute) || '-') +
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
	/** Các sự kiện đang gắn: { trigger, mask }. */
	let bound = null

	/**
	 * Đánh thức gấu mèo: gắn Paw vào sự kiện config.trigger và phím Enter / Space,
	 * gắn Mask vào mousemove (chỉ khi config.mask = true).
	 * Được gọi tự động khi nạp thư viện.
	 */
	function wake() {
		if (awake) return
		bound = { trigger: config.trigger, mask: !!config.mask }
		document.addEventListener(bound.trigger, paw)
		document.addEventListener('keydown', pawKey)
		if (bound.mask) document.addEventListener('mousemove', mask)
		if (document.readyState === 'loading') {
			document.addEventListener('DOMContentLoaded', befriendPage, { once: true })
		} else {
			befriendPage()
		}
		awake = true
	}

	/**
	 * Cho gấu mèo đi ngủ: gỡ Paw và Mask khỏi document.
	 */
	function sleep() {
		if (!awake) return
		document.removeEventListener(bound.trigger, paw)
		document.removeEventListener('keydown', pawKey)
		document.removeEventListener('mousemove', mask)
		awake = false
	}

	/**
	 * Chế độ tương thích bản 1.x: tạo các hàm global addComponent, fetchComponent,
	 * observation, invoke, và nhận thêm thuộc tính comptTarget / comptAbout.
	 * Muốn giữ nguyên toàn bộ hành vi cũ, gọi thêm:
	 *   RC.configure({ escape: false, cache: 'local', mask: true })
	 * @returns {Object} RC
	 * @example RC.legacy()
	 */
	function legacy() {
		const add = function (key, name) {
			const list = toList(config[key])
			if (list.indexOf(name) < 0) config[key] = list.concat(name)
		}
		add('trickAttribute', 'comptTarget')
		add('aboutAttribute', 'comptAbout')
		window.addComponent = drop
		window.fetchComponent = swap
		window.observation = observation
		window.invoke = paw
		befriendPage()
		return RC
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
		forget: forget,
		legacy: legacy,
		climb: climb,
		paw: paw,
		mask: mask,
		wake: wake,
		sleep: sleep,

		// tên cũ, giữ để code cũ vẫn chạy (hàm global cũ: gọi RC.legacy())
		loadComponent: forage,
		render: wash,
		addComponent: drop,
		fetchComponent: swap,
		clearComponentCache: cleanDen,
		spell: trick,
		mantra: instinct,
		observation: observation,
		invoke: paw,
		inspect: mask,
		start: wake,
		stop: sleep
	}

	window.RC = RC
	window.RaccoonPiece = RC

	// cho bundler (webpack, Vite...): import RC from 'raccoon-piece'
	if (typeof module === 'object' && module && module.exports) module.exports = RC

	wake()
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null)
