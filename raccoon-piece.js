/*
 * RACCOON PIECE 🦝 v3.1.0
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
 *   // trang lớn nhiều khu vực: mỗi khu vực một hang riêng (thư mục, cache, dọn riêng)
 *   const shop = RC.den({ name: 'shop', componentPath: 'shop/', cache: 'local' })
 *   shop.drop('cart', 'sidebar', cart)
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
 *   // chỉ phần tử đáng tin mới gọi được Trick: HTML gốc của trang và HTML do RC.drop tạo ra;
 *   // HTML do code của bạn tự chèn thì gọi RC.trust(node)
 *   RC.trust(toolbar)
 *
 *   // đa ngữ: _(0xb12, "ghi chú") trong component / trang, bản dịch trong lang/<mã>.lang
 *   RC.configure({ langPath: 'lang/', defaultLang: 'vi' })
 *   RC.translate()          // dịch HTML gốc của trang; component thả bằng drop tự dịch
 *   RC._(0xb12, 'Đã lưu')  // dịch trong JS
 *   RC.lang('en')           // đổi ngôn ngữ (tải lại trang)
 *
 *   // gọi Trick bằng code (ví dụ làm tool cho AI agent), xem danh sách Trick
 *   await RC.perform('openChat', { userId: '7' })
 *   RC.tricks() // ['openChat', ...]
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

	const VERSION = '3.1.0'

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
		// component chỉ được tải từ bên trong thư mục này: tên có '..', '?', '#', '%', '\\'... bị chặn
		componentPath: 'components/',
		// danh sách component / thư mục con được phép tải, ví dụ ['user-card', 'admin/']
		// null = mọi component nằm trong componentPath; có danh sách thì ngoài danh sách đều bị chặn
		allow: null,
		// đa ngữ: thư mục chứa các file .lang (vi.lang, en.lang...)
		langPath: 'lang/',
		// ngôn ngữ chỉ định; null = lấy ?lang= trên URL, rồi lựa chọn đã lưu bằng RC.lang(), rồi defaultLang
		lang: null,
		// ngôn ngữ mặc định khi bản dịch thiếu; null = chưa dùng đa ngữ, _(id, "chữ") hiện đúng chữ ghi chú
		defaultLang: null,
		// nơi cất component đã tải:
		//   'memory' = giữ trong bộ nhớ của trang, tải lại khi mở trang mới (trình duyệt tự cache theo HTTP)
		//   'local'  = cất vào localStorage, dùng lại giữa các lần mở trang; nhớ đổi cacheVersion khi sửa component
		//   false    = không cất, lần nào cũng tải
		cache: 'memory',
		// phiên bản cache 'local'; đổi giá trị này khi sửa component để bỏ bản cũ đã cất
		cacheVersion: '',
		// tiền tố key cache trong localStorage (key = tiền tố + tên den | phiên bản | URL đầy đủ của component)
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
	 * Tạo lỗi kèm mã cố định (error.code), để code và AI agent xử lý lỗi theo mã
	 * thay vì phải đọc câu chữ.
	 * @param {string} code - ví dụ 'RC_NAME_BLOCKED'
	 * @param {string} message - mô tả cho người đọc
	 * @returns {Error}
	 */
	function fail(code, message) {
		const error = new Error(message)
		error.code = code
		return error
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

	/** Các cài đặt mà mỗi den được đặt riêng qua RC.den(); còn lại lấy theo config chung. */
	const DEN_OPTIONS = ['name', 'domain', 'componentPath', 'allow', 'cache', 'cacheVersion', 'minifyComponent', 'escape', 'timeout']

	/** Các component đang được tha về (khoá: phạm vi|URL), tránh tải trùng khi gọi cùng lúc. */
	const foraging = {}

	/** Hang trong bộ nhớ (cache: 'memory'): phạm vi|URL -> template. */
	const memory = new Map()

	/**
	 * Hàng đợi chèn của từng node đích, dùng chung cho mọi den. Các component được tải
	 * song song nhưng luôn được chèn vào cùng 1 đích theo đúng thứ tự gọi drop / swap.
	 * @type {Map<string|Element, Promise>}
	 */
	const lanes = new Map()

	/**
	 * Lấy 1 cài đặt của den: ưu tiên cài đặt riêng, không có thì lấy config chung.
	 * @param {?Object} own - cài đặt riêng của den (null = den mặc định)
	 * @param {string} key - tên cài đặt
	 * @returns {*}
	 */
	function setting(own, key) {
		return own && has(own, key) ? own[key] : config[key]
	}

	/**
	 * Kiểu cất component của den.
	 * @param {?Object} own
	 * @returns {'memory'|'local'|false} true được hiểu là 'local' như ở bản 1.x
	 */
	function cacheMode(own) {
		const cache = setting(own, 'cache')
		if (cache === true) return 'local'
		return cache === 'local' || cache === 'memory' ? cache : false
	}

	/**
	 * Gốc để tính địa chỉ component: domain của den, defaultDomain, hoặc trang hiện tại.
	 * @param {?Object} own
	 * @returns {string}
	 */
	function denBase(own) {
		const domain = setting(own, 'domain') || (typeof defaultDomain !== 'undefined' ? defaultDomain : null)
		if (!domain) return document.baseURI
		return domain.endsWith('/') ? domain : domain + '/'
	}

	/**
	 * Tên component hợp lệ: các đoạn gồm chữ, số, _ - . nối bằng /, mỗi đoạn không bắt đầu
	 * bằng dấu chấm. Nhờ vậy tên không thể chứa '..', '/' ở đầu, '?', '#', '%', '\\', ':'...
	 */
	const SAFE_NAME = /^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/

	/**
	 * Tên component có nằm trong danh sách allow không.
	 * Mục kết thúc bằng '/' (hoặc '/*') là cả thư mục con đó, còn lại là đúng 1 component.
	 * @param {string[]} allow - danh sách được phép
	 * @param {string} name - tên component
	 * @returns {boolean}
	 */
	function allowed(allow, name) {
		return [].concat(allow).some(function (item) {
			item = String(item)
			if (item.slice(-2) === '/*') item = item.slice(0, -1)
			return item.slice(-1) === '/' ? name.indexOf(item) === 0 : name === item
		})
	}

	/**
	 * Thư mục gốc của den: chỉ component nằm bên trong địa chỉ này mới được tải.
	 * @param {?Object} own
	 * @returns {string}
	 */
	function denRoot(own) {
		return new URL(setting(own, 'componentPath'), denBase(own)).href
	}

	/**
	 * Tạo địa chỉ file của component, kèm 4 lớp kiểm tra để tên component lấy từ dữ liệu
	 * người dùng không thể kéo HTML lạ vào trang:
	 *   1. tên chỉ gồm chữ, số, _ - . và / giữa các thư mục (chặn '..', '?', '#', '%', '\\'...)
	 *   2. nếu có danh sách allow: tên phải nằm trong danh sách
	 *   3. URL phải thuộc đúng domain được phép (domain của den, defaultDomain hoặc của trang)
	 *   4. URL phải nằm bên trong thư mục componentPath
	 * @param {?Object} own
	 * @param {string} name - tên component
	 * @returns {string} URL đầy đủ tới file .html
	 * @throws {Error} khi tên không hợp lệ hoặc URL nằm ngoài vùng được phép
	 */
	function denUrl(own, name) {
		if (typeof name !== 'string' || !SAFE_NAME.test(name)) {
			throw fail('RC_NAME_BLOCKED', 'tên component "' + name + '" không hợp lệ (chỉ dùng chữ, số, _ - . và / giữa các thư mục), đã chặn')
		}
		const allow = setting(own, 'allow')
		if (allow && !allowed(allow, name)) {
			throw fail('RC_NOT_ALLOWED', 'component "' + name + '" không có trong danh sách allow, đã chặn')
		}
		const base = denBase(own)
		const url = new URL(setting(own, 'componentPath') + name + '.html', base)
		const origin = new URL(base).origin
		if (url.origin !== origin) {
			throw fail('RC_OUT_OF_DOMAIN', 'component "' + name + '" trỏ ra ngoài ' + origin + ', đã chặn')
		}
		if (url.href.indexOf(denRoot(own)) !== 0 || url.search || url.hash) {
			throw fail('RC_OUT_OF_PATH', 'component "' + name + '" nằm ngoài thư mục ' + denRoot(own) + ', đã chặn')
		}
		return url.href
	}

	/**
	 * Tải 1 URL, báo lỗi nếu quá thời gian cho phép mà chưa có phản hồi.
	 * @param {string} url
	 * @param {number} timeout - mili giây; 0 = chờ mãi
	 * @returns {Promise<Response>}
	 */
	function fetchWithTimeout(url, timeout) {
		if (!timeout || typeof AbortController === 'undefined') return fetch(url)
		const controller = new AbortController()
		const timer = setTimeout(function () {
			controller.abort()
		}, timeout)
		return fetch(url, { signal: controller.signal })
			.catch(function (error) {
				if (controller.signal.aborted) {
					throw fail('RC_TIMEOUT', 'quá ' + timeout + 'ms vẫn chưa tải xong ' + url)
				}
				throw error
			})
			.finally(function () {
				clearTimeout(timer)
			})
	}

	/**
	 * Bỏ ký tự | (dùng làm dấu phân cách trong key cache).
	 * @param {*} value
	 * @returns {string}
	 */
	function clean(value) {
		return String(value === undefined || value === null ? '' : value).replace(/\|/g, '_')
	}

	/**
	 * Phạm vi của den: tên den, hoặc chuỗi rỗng với den mặc định.
	 * Cache, dọn bản cũ và cleanDen của mỗi den chỉ tác động trong phạm vi này.
	 * @param {?Object} own
	 * @returns {string}
	 */
	function scopeOf(own) {
		return own ? clean(own.name) : ''
	}

	/**
	 * Key cache 'local' của 1 component: tiền tố + phạm vi | phiên bản | URL đầy đủ.
	 * Dùng URL nên các dự án khác nhau trên cùng domain không đè cache nhau.
	 * @param {?Object} own
	 * @param {string} url
	 * @returns {string}
	 */
	function cacheKey(own, url) {
		return config.cachePrefix + scopeOf(own) + '|' + clean(setting(own, 'cacheVersion')) + '|' + url
	}

	/**
	 * Đọc phạm vi và phiên bản từ 1 key cache.
	 * @param {string} key
	 * @returns {?{scope: string, version: string}} null nếu không phải key của Raccoon Piece 2.1+
	 */
	function parseKey(key) {
		if (key.indexOf(config.cachePrefix) !== 0) return null
		const rest = key.slice(config.cachePrefix.length)
		const a = rest.indexOf('|')
		const b = rest.indexOf('|', a + 1)
		if (a < 0 || b < 0) return null
		return { scope: rest.slice(0, a), version: rest.slice(a + 1, b) }
	}

	/**
	 * Duyệt các key cache của Raccoon Piece trong localStorage, xoá key mà hàm chọn trả về true.
	 * @param {function(string, ?Object): boolean} pickKey - (key, thông tin key) => có xoá không
	 */
	function sweep(pickKey) {
		try {
			Object.keys(window.localStorage).forEach(function (k) {
				if (k.indexOf(config.cachePrefix) === 0 && pickKey(k, parseKey(k))) {
					window.localStorage.removeItem(k)
				}
			})
		} catch (e) {}
	}

	/** Phiên bản đã dọn của từng phạm vi. */
	const pruned = {}

	/**
	 * Xoá component đã cất của cùng den nhưng khác cacheVersion, và key kiểu cũ (bản 2.0
	 * trở về trước). Chỉ đụng tới den của mình, nên các den khác dù khác cacheVersion
	 * cũng không bị ảnh hưởng. Mỗi phạm vi chỉ dọn 1 lần cho mỗi phiên bản.
	 * @param {?Object} own
	 */
	function pruneDen(own) {
		const scope = scopeOf(own)
		const version = clean(setting(own, 'cacheVersion'))
		if (pruned[scope] === version) return
		pruned[scope] = version
		sweep(function (k, info) {
			return !info || (info.scope === scope && info.version !== version)
		})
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

	/** Thuộc tính chứa URL: dữ liệu đổ vào đây không được mang javascript:, vbscript:... */
	const URL_ATTRS = /^(href|src|action|formaction|poster|data|background|cite|codebase|manifest|xlink:href)$/

	/**
	 * URL có an toàn không: đường dẫn tương đối, http(s), mailto, tel, sms hoặc data:image/.
	 * Giải mã ký tự HTML và bỏ ký tự điều khiển / khoảng trắng như trình duyệt trước khi xét.
	 * @param {string} value - giá trị thuộc tính (đã mã hoá HTML)
	 * @returns {boolean}
	 */
	function safeUrl(value) {
		let url = value
		if (url.indexOf('&') >= 0) {
			const box = document.createElement('textarea')
			box.innerHTML = url
			url = box.value
		}
		url = url.replace(/[\x00-\x20\x7f-\x9f]+/g, '').toLowerCase()
		const scheme = /^([a-z][a-z0-9+.-]*):/.exec(url)
		return !scheme || /^(https?|mailto|tel|sms)$/.test(scheme[1]) || url.indexOf('data:image/') === 0
	}

	/** Khoảng trắng trong HTML. */
	const SPACE = /[\t\n\f\r ]/

	/**
	 * "Rửa" template cùng dữ liệu: thay các chỗ {{khoá}} bằng data[khoá].
	 *   - {{khoá}}: mã hoá ký tự HTML (khi escape = true, mặc định)
	 *   - {{{khoá}}}: chèn nguyên HTML, chỉ dùng với dữ liệu bạn tin tưởng
	 * Hỗ trợ khoá lồng nhau {{user.name}}. Giá trị null / undefined thành chuỗi rỗng.
	 * Các khoá không có trong data được giữ nguyên.
	 *
	 * wash hiểu vị trí của từng {{khoá}} trong HTML và luôn chặn các chỗ mà mã hoá HTML
	 * không đủ an toàn:
	 *   - thuộc tính URL (href, src, action...) chỉ nhận đường dẫn tương đối, http(s),
	 *     mailto, tel, sms, data:image/; URL khác (javascript:...) thành '#rc-blocked'
	 *     và được báo về onError (RC_UNSAFE_URL)
	 *   - {{khoá}} trong thuộc tính on* (onclick...), trong giá trị không có dấu nháy, hoặc
	 *     nằm trong thẻ nhưng ngoài giá trị thuộc tính: báo lỗi RC_UNSAFE_TEMPLATE
	 * Các chỗ _(0xb12, "ghi chú") được đổi thành bản dịch (xem RC._), theo cùng các luật trên.
	 * @param {string} template - chuỗi HTML chứa các {{khoá}}
	 * @param {Object} [data] - dữ liệu đổ vào template
	 * @param {boolean} [escape=config.escape] - true = mã hoá ký tự HTML trong {{khoá}}
	 * @returns {string} HTML đã đổ dữ liệu
	 * @throws {Error} RC_UNSAFE_TEMPLATE khi {{khoá}} nằm ở chỗ không an toàn
	 * @example RC.wash('<b>{{name}}</b>', { name: 'Bông' }) // '<b>Bông</b>'
	 * @example RC.wash('{{user.name}}', { user: { name: 'Mochi' } }) // 'Mochi'
	 * @example RC.wash('{{{icon}}}', { icon: '<i>🦝</i>' }) // '<i>🦝</i>'
	 * @example RC.wash('<a href="{{u}}">', { u: 'javascript:alert(1)' }) // '<a href="#rc-blocked">'
	 */
	function wash(template, data, escape = config.escape) {
		const html = String(template)
		if (!data && html.indexOf('_(') < 0) return template
		const source = data || {}
		const holes = /\{\{\{([^{}]+)\}\}\}|\{\{([^{}]+)\}\}|_\(\s*(0x[0-9a-fA-F]+)\s*(?:,\s*(?:"([^"]*)"|'([^']*)'))?\s*\)/g
		let hole = holes.exec(html)
		let out = ''
		// trạng thái đọc HTML: text, comment, tag, beforeAttr, attrName, afterAttrName,
		// beforeValue, dq / sq (giá trị trong nháy kép / đơn), uq (giá trị không nháy)
		let state = 'text'
		let attr = ''
		let valueAt = 0
		let filled = false

		function endValue() {
			if (filled && URL_ATTRS.test(attr) && !safeUrl(out.slice(valueAt))) {
				report(fail('RC_UNSAFE_URL', attr + '="' + out.slice(valueAt) + '" không an toàn, đã thay bằng #rc-blocked'), {
					type: 'wash',
					name: attr
				})
				out = out.slice(0, valueAt) + '#rc-blocked'
			}
			filled = false
		}

		function unsafe(key, why) {
			throw fail('RC_UNSAFE_TEMPLATE', '{{' + key + '}} ' + why)
		}

		let i = 0
		while (i < html.length) {
			if (hole && hole.index === i && hole[3] !== undefined) {
				// _(0xb12, "ghi chú"): đổi thành bản dịch, luôn là chữ thường (mã hoá HTML)
				const id = hole[3]
				if (/^(tag|beforeAttr|attrName|afterAttrName)$/.test(state)) {
					unsafe(id, 'nằm trong thẻ nhưng ngoài giá trị thuộc tính; hãy đặt trong attr="..."')
				}
				if (state === 'beforeValue' || state === 'uq') unsafe(id, 'nằm trong giá trị thuộc tính không có dấu nháy')
				if (/^(dq|sq)$/.test(state) && attr.indexOf('on') === 0) unsafe(id, 'nằm trong thuộc tính ' + attr)
				if (/^(dq|sq)$/.test(state)) filled = true
				const found = lookup(id)
				const note = hole[4] !== undefined ? hole[4] : hole[5] !== undefined ? hole[5] : ''
				if (found === null) missing(id)
				out += fillText(found === null ? note : escapeHtml(found), source, true)
				i += hole[0].length
				hole = holes.exec(html)
				continue
			}
			if (hole && hole.index === i) {
				const raw = hole[1] !== undefined
				const key = (raw ? hole[1] : hole[2]).trim()
				const value = pick(source, key)
				if (value === MISSING) {
					out += hole[0]
				} else {
					const text = value === null || value === undefined ? '' : String(value)
					const escaped = !raw && escape
					if (escaped && /^(tag|beforeAttr|attrName|afterAttrName)$/.test(state)) {
						unsafe(key, 'nằm trong thẻ nhưng ngoài giá trị thuộc tính; hãy đặt trong attr="..."')
					}
					if (state === 'beforeValue') {
						state = 'uq'
						valueAt = out.length
						filled = false
					}
					if (escaped && state === 'uq') unsafe(key, 'nằm trong giá trị thuộc tính không có dấu nháy; hãy viết ' + attr + '="..."')
					if (escaped && /^(dq|sq|uq)$/.test(state) && attr.indexOf('on') === 0) {
						unsafe(key, 'nằm trong thuộc tính ' + attr + '; hãy dùng Trick thay cho ' + attr)
					}
					if (/^(dq|sq|uq)$/.test(state)) filled = true
					out += escaped ? escapeHtml(text) : text
				}
				i += hole[0].length
				hole = holes.exec(html)
				continue
			}

			const c = html[i]
			if (state === 'text') {
				if (c === '<' && html.startsWith('<!--', i)) state = 'comment'
				else if (c === '<' && /[A-Za-z/!?]/.test(html[i + 1] || '')) state = 'tag'
			} else if (state === 'comment') {
				if (html.startsWith('-->', i)) {
					out += '-->'
					i += 3
					state = 'text'
					continue
				}
			} else if (state === 'dq' || state === 'sq') {
				if (c === (state === 'dq' ? '"' : "'")) {
					endValue()
					state = 'beforeAttr'
				}
			} else if (state === 'uq') {
				if (SPACE.test(c) || c === '>') {
					endValue()
					state = c === '>' ? 'text' : 'beforeAttr'
				}
			} else if (c === '>') {
				state = 'text'
			} else if (state === 'tag') {
				if (SPACE.test(c) || c === '/') state = 'beforeAttr'
			} else if (state === 'beforeAttr') {
				if (!SPACE.test(c) && c !== '/') {
					state = 'attrName'
					attr = c.toLowerCase()
				}
			} else if (state === 'attrName' || state === 'afterAttrName') {
				if (c === '=') state = 'beforeValue'
				else if (c === '/') state = 'beforeAttr'
				else if (SPACE.test(c)) state = 'afterAttrName'
				else if (state === 'attrName') attr += c.toLowerCase()
				else {
					state = 'attrName'
					attr = c.toLowerCase()
				}
			} else if (state === 'beforeValue') {
				if (c === '"' || c === "'") {
					state = c === '"' ? 'dq' : 'sq'
					valueAt = out.length + 1
					filled = false
				} else if (!SPACE.test(c)) {
					state = 'uq'
					valueAt = out.length
					filled = false
				}
			}
			out += c
			i++
		}
		if (/^(dq|sq|uq)$/.test(state)) endValue()
		return out
	}

	/**
	 * Tha template của component về theo cài đặt của 1 den.
	 * @param {?Object} own - cài đặt riêng của den (null = den mặc định)
	 * @param {string} name - tên component
	 * @returns {Promise<string>}
	 */
	function forageIn(own, name) {
		let url
		try {
			url = denUrl(own, name)
		} catch (error) {
			return Promise.reject(error)
		}
		const id = scopeOf(own) + '|' + url
		const mode = cacheMode(own)
		if (mode === 'memory' && memory.has(id)) return Promise.resolve(memory.get(id))
		let key = null
		if (mode === 'local') {
			pruneDen(own)
			key = cacheKey(own, url)
			const cached = cacheGet(key)
			if (cached !== null) return Promise.resolve(cached)
		}
		if (foraging[id]) return foraging[id]

		const minify = setting(own, 'minifyComponent')
		const root = denRoot(own)
		foraging[id] = fetchWithTimeout(url, setting(own, 'timeout'))
			.then(function (response) {
				if (!response.ok) {
					const error = fail('RC_HTTP', 'không tha được component ' + name + ' (' + response.status + ')')
					error.status = response.status
					throw error
				}
				// server chuyển hướng ra ngoài thư mục component thì cũng chặn
				if (response.url && response.url.indexOf(root) !== 0) {
					throw fail('RC_OUT_OF_PATH', 'component "' + name + '" bị chuyển hướng tới ' + response.url + ', đã chặn')
				}
				return response.text()
			})
			.then(function (html) {
				if (minify) html = html.replaceAll('\n', '').replaceAll('\t', '')
				if (mode === 'memory') memory.set(id, html)
				if (mode === 'local') cacheSet(key, html)
				return html
			})
			.finally(function () {
				delete foraging[id]
			})
		return foraging[id]
	}

	/**
	 * Tha component về theo cài đặt của 1 den, rửa cùng dữ liệu rồi chèn vào node
	 * đích theo thứ tự gọi.
	 * @param {?Object} own - cài đặt riêng của den (null = den mặc định)
	 * @param {string} name - tên component
	 * @param {string|Element} target - id hoặc node cha nơi chứa component
	 * @param {Object|Object[]} [data] - dữ liệu đổ vào component; mảng = mỗi phần tử 1 bản
	 * @param {InsertPosition} mode - vị trí chèn
	 * @param {boolean} replace - true = dọn trống node đích ngay trước khi chèn
	 * @returns {Promise<Element>} node đích; bị reject nếu lỗi (lỗi cũng được báo về onError)
	 */
	function placeIn(own, name, target, data, mode, replace) {
		const template = forageIn(own, name)
		const escape = setting(own, 'escape')
		const before = lanes.get(target) || Promise.resolve()

		const job = before
			.then(function () {
				return template
			})
			.then(function (html) {
				// component có chỗ cần dịch: chờ file ngôn ngữ tải xong
				return html.indexOf('_(') >= 0
					? ready().then(function () {
							return html
						})
					: html
			})
			.then(function (html) {
				const node = resolveNode(target)
				if (!node) {
					throw fail('RC_NO_TARGET', 'không tìm thấy node ' + target + ' cho component ' + name)
				}
				if (replace) node.replaceChildren()
				const content = Array.isArray(data)
					? data
							.map(function (item) {
								return wash(html, item, escape)
							})
							.join('')
					: wash(html, data, escape)
				// dựng HTML trong <template> để đánh dấu tin cậy từng phần tử trước khi chèn
				const box = document.createElement('template')
				box.innerHTML = content
				trust(box.content)
				markSpoken(box.content)
				insertAt(node, mode, box.content)
				befriend(node)
				log('drop:', name, '->', target)
				return node
			})
			.catch(function (error) {
				const info = { type: 'den', name: name, target: target }
				if (own) info.den = scopeOf(own)
				report(error, info)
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
	 * Dọn hang của 1 den: chỉ xoá component đã cất của den đó.
	 * @param {?Object} own - cài đặt riêng của den (null = den mặc định)
	 * @param {string} [name] - tên component; bỏ trống để dọn cả hang của den
	 */
	function cleanIn(own, name) {
		const scope = scopeOf(own)
		let url = null
		if (name) {
			try {
				url = denUrl(own, name)
			} catch (e) {
				return
			}
		}
		memory.forEach(function (html, id) {
			if (url ? id === scope + '|' + url : id.indexOf(scope + '|') === 0) memory.delete(id)
		})
		sweep(function (k, info) {
			if (!info || info.scope !== scope) return false
			return url ? k.slice(-url.length - 1) === '|' + url : true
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
		return forageIn(null, name)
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
		return placeIn(null, name, target, data, mode, false)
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
		return placeIn(null, name, target, data, mode, true)
	}

	/**
	 * Dọn hang: xoá component đã cất (cả trong bộ nhớ lẫn localStorage).
	 * @param {string} [name] - tên component cần xoá khỏi den mặc định; bỏ trống để dọn
	 *   hang của mọi den
	 * @example RC.cleanDen()            // dọn hang của mọi den
	 * @example RC.cleanDen('user-card') // chỉ bỏ 1 component của den mặc định
	 */
	function cleanDen(name) {
		if (name) return cleanIn(null, name)
		memory.clear()
		sweep(function () {
			return true
		})
	}

	/**
	 * Tạo 1 hang riêng (den) với cài đặt riêng, dành cho trang lớn có nhiều khu vực:
	 * mỗi khu vực lấy component từ thư mục / domain riêng, cache riêng, dọn riêng.
	 * Cài đặt nào không ghi thì lấy theo RC.configure(). Paw (Trick, Instinct) vẫn dùng chung.
	 * Den chỉ tải được component nằm trong componentPath của nó, và nếu có allow thì chỉ
	 * những component / thư mục con có trong danh sách. Danh sách được chép và khoá lại
	 * ngay khi tạo den.
	 * @param {string|{name?: string, domain?: string, componentPath?: string, allow?: string[],
	 *   cache?: ('memory'|'local'|boolean), cacheVersion?: string, minifyComponent?: boolean,
	 *   escape?: boolean, timeout?: number}} [options] - cài đặt riêng; hoặc truyền thẳng các
	 *   thư mục / component được phép: RC.den('admin/', 'shared/button')
	 *   name: tên den, dùng làm phạm vi cache và báo lỗi; mặc định là địa chỉ thư mục component
	 * @returns {{name: string, forage: Function, wash: Function, drop: Function, swap: Function, cleanDen: Function}}
	 * @example
	 * const shop = RC.den({ name: 'shop', componentPath: 'shop/', cache: 'local', cacheVersion: '3' })
	 * shop.drop('cart', 'sidebar', cart)
	 * shop.cleanDen() // chỉ dọn hang của shop
	 * @example
	 * const admin = RC.den('admin/', 'shared/button') // chỉ tải admin/* và shared/button
	 * admin.drop('admin/user-table', 'main', users)
	 * admin.drop('shop/cart', 'main') // bị chặn: ngoài danh sách
	 */
	function den(options) {
		if (typeof options === 'string') options = { allow: [].slice.call(arguments) }
		const own = {}
		Object.keys(options || {}).forEach(function (key) {
			if (DEN_OPTIONS.indexOf(key) < 0) {
				console.warn('[RC] den không nhận tuỳ chọn "' + key + '"; tuỳ chọn này lấy theo RC.configure()')
				return
			}
			own[key] = options[key]
		})
		// chép và đóng băng danh sách allow: sửa mảng gốc sau này cũng không nới được den
		if (own.allow) own.allow = Object.freeze([].concat(own.allow).map(String))
		if (!own.name) own.name = new URL(setting(own, 'componentPath'), denBase(own)).href

		return Object.freeze({
			name: scopeOf(own),
			forage: function (name) {
				return forageIn(own, name)
			},
			wash: function (template, data, escape) {
				return wash(template, data, escape === undefined ? setting(own, 'escape') : escape)
			},
			drop: function (name, target, data, mode) {
				return placeIn(own, name, target, data, mode || 'beforeend', false)
			},
			swap: function (name, target, data, mode) {
				return placeIn(own, name, target, data, mode || 'beforeend', true)
			},
			cleanDen: function (name) {
				cleanIn(own, name)
			}
		})
	}

	/* =====================================================================
	 * ĐA NGỮ: _(0xb12, "ghi chú") VÀ FILE .lang
	 * ===================================================================== */

	/** Mã ngôn ngữ hợp lệ: vi, en, en-US, zh-Hant... */
	const LANG_CODE = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i

	/** Key localStorage lưu ngôn ngữ người dùng chọn bằng RC.lang(). */
	const LANG_KEY = 'rc-lang'

	/** Các từ điển đã tải: URL file .lang -> Map(id -> bản dịch). */
	const dictionaries = {}

	/** Lần tải file ngôn ngữ đang dùng: { key, promise }. */
	let speaking = null

	/** Các mã đã báo thiếu bản dịch (mỗi mã báo 1 lần cho mỗi bộ ngôn ngữ). */
	const silent = new Set()

	/**
	 * Chuẩn hoá mã nội dung: '0xB12', '0x0b12' và số 0xb12 đều thành '0xb12'.
	 * @param {string|number} id
	 * @returns {string}
	 */
	function normalizeId(id) {
		if (typeof id === 'number') return '0x' + id.toString(16)
		return String(id)
			.trim()
			.toLowerCase()
			.replace(/^0x0+(?=[0-9a-f])/, '0x')
	}

	/**
	 * Đọc nội dung file .lang: mỗi dòng "0xb12 = bản dịch"; dòng trống và dòng bắt đầu
	 * bằng # được bỏ qua; \n trong bản dịch là xuống dòng, \\ là dấu \.
	 * @param {string} text
	 * @returns {Map<string, string>}
	 */
	function parseLang(text) {
		const dict = new Map()
		String(text)
			.split(/\r?\n/)
			.forEach(function (line) {
				const m = /^\s*(0x[0-9a-f]+)\s*=\s?(.*)$/i.exec(line)
				if (!m) return
				const value = m[2].trim().replace(/\\(n|\\)/g, function (all, c) {
					return c === 'n' ? '\n' : '\\'
				})
				dict.set(normalizeId(m[1]), value)
			})
		return dict
	}

	/**
	 * Ngôn ngữ đang dùng: config.lang, nếu không có thì ?lang= trên URL, rồi lựa chọn
	 * đã lưu bằng RC.lang(), cuối cùng là config.defaultLang.
	 * @returns {?string}
	 */
	function currentLang() {
		if (config.lang) return config.lang
		let code = null
		try {
			code = new URLSearchParams(window.location.search).get('lang')
		} catch (e) {}
		if (!code) {
			try {
				code = window.localStorage.getItem(LANG_KEY)
			} catch (e) {}
		}
		return code && LANG_CODE.test(code) ? code : config.defaultLang
	}

	/**
	 * Các ngôn ngữ dùng để tra bản dịch, theo thứ tự ưu tiên.
	 * @returns {string[]}
	 */
	function langList() {
		const list = []
		;[currentLang(), config.defaultLang].forEach(function (code) {
			if (code && list.indexOf(code) < 0) list.push(code)
		})
		return list
	}

	/**
	 * Địa chỉ file .lang của 1 ngôn ngữ, khoá trong thư mục config.langPath như component.
	 * @param {string} code
	 * @returns {string}
	 * @throws {Error} RC_BAD_LANG khi mã ngôn ngữ không hợp lệ hoặc file nằm ngoài langPath
	 */
	function langUrl(code) {
		if (typeof code !== 'string' || !LANG_CODE.test(code)) {
			throw fail('RC_BAD_LANG', 'mã ngôn ngữ "' + code + '" không hợp lệ, đã chặn')
		}
		const base = denBase(null)
		const root = new URL(config.langPath, base).href
		const url = new URL(config.langPath + code + '.lang', base)
		if (url.origin !== new URL(base).origin || url.href.indexOf(root) !== 0) {
			throw fail('RC_BAD_LANG', 'file ngôn ngữ "' + code + '" nằm ngoài ' + root + ', đã chặn')
		}
		return url.href
	}

	/**
	 * Tải 1 file .lang (mỗi file chỉ tải 1 lần). Lỗi được báo về onError và coi như
	 * từ điển rỗng, để trang vẫn hiện chữ dự phòng thay vì hỏng.
	 * @param {string} code
	 * @returns {Promise<void>}
	 */
	function loadLang(code) {
		let url
		try {
			url = langUrl(code)
		} catch (error) {
			report(error, { type: 'lang', name: String(code) })
			return Promise.resolve()
		}
		if (dictionaries[url]) return Promise.resolve()
		const root = new URL(config.langPath, denBase(null)).href
		return fetchWithTimeout(url, config.timeout)
			.then(function (response) {
				if (!response.ok) {
					const error = fail('RC_HTTP', 'không tải được file ngôn ngữ ' + code + ' (' + response.status + ')')
					error.status = response.status
					throw error
				}
				if (response.url && response.url.indexOf(root) !== 0) {
					throw fail('RC_BAD_LANG', 'file ngôn ngữ ' + code + ' bị chuyển hướng tới ' + response.url + ', đã chặn')
				}
				return response.text()
			})
			.then(function (text) {
				dictionaries[url] = parseLang(text)
			})
			.catch(function (error) {
				dictionaries[url] = new Map()
				report(error, { type: 'lang', name: code })
			})
	}

	/**
	 * Chờ các file ngôn ngữ đang dùng (ngôn ngữ chỉ định và ngôn ngữ mặc định) tải xong.
	 * RC.drop / RC.swap / RC.translate tự chờ; chỉ cần gọi trước khi dùng RC._() lúc
	 * trang vừa mở.
	 * @returns {Promise<void>}
	 * @example await RC.ready(); alert(RC._(0xb12, 'Đã lưu'))
	 */
	function ready() {
		const list = langList()
		const key = config.langPath + '|' + list.join('|')
		if (!speaking || speaking.key !== key) {
			speaking = {
				key: key,
				promise: Promise.all(list.map(loadLang)).then(function () {})
			}
		}
		return speaking.promise
	}

	/**
	 * Tra bản dịch của 1 mã theo thứ tự ngôn ngữ.
	 * @param {string|number} id
	 * @returns {?string} bản dịch, hoặc null nếu không có (hoặc file chưa tải xong)
	 */
	function lookup(id) {
		const key = normalizeId(id)
		const list = langList()
		for (let i = 0; i < list.length; i++) {
			let url
			try {
				url = langUrl(list[i])
			} catch (e) {
				continue
			}
			const dict = dictionaries[url]
			if (dict && dict.has(key)) return dict.get(key)
		}
		return null
	}

	/**
	 * Báo (1 lần) rằng 1 mã không có bản dịch nào và đang hiện chữ ghi chú.
	 * Chỉ báo khi đã dùng đa ngữ (có ngôn ngữ) và file ngôn ngữ đã tải xong.
	 * @param {string|number} id
	 */
	function missing(id) {
		const list = langList()
		if (!list.length || !speaking || speaking.key !== config.langPath + '|' + list.join('|')) return
		const key = normalizeId(id) + '|' + list.join('|')
		if (silent.has(key)) return
		silent.add(key)
		report(fail('RC_NO_TRANSLATION', 'mã ' + normalizeId(id) + ' chưa có bản dịch (' + list.join(', ') + '), đang hiện chữ ghi chú'), {
			type: 'lang',
			name: normalizeId(id)
		})
	}

	/**
	 * Đổ dữ liệu vào các {{khoá}} trong 1 đoạn chữ. {{{khoá}}} cũng chỉ được đổ như
	 * {{khoá}}, để bản dịch không bao giờ chèn được HTML thô.
	 * @param {string} text
	 * @param {Object} [data]
	 * @param {boolean} escaped - true = mã hoá HTML giá trị (khi kết quả là HTML)
	 * @returns {string}
	 */
	function fillText(text, data, escaped) {
		if (!data) return text
		return text.replace(/\{\{([^{}]+)\}\}/g, function (match, key) {
			const value = pick(data, key.trim())
			if (value === MISSING) return match
			const plain = value === null || value === undefined ? '' : String(value)
			return escaped ? escapeHtml(plain) : plain
		})
	}

	/** Chỗ cần dịch trong 1 đoạn chữ: _(0xb12, "ghi chú") hoặc _(0xb12, 'ghi chú') hoặc _(0xb12). */
	const MARK = /_\(\s*(0x[0-9a-fA-F]+)\s*(?:,\s*(?:"([^"]*)"|'([^']*)'))?\s*\)/g

	/**
	 * Lấy chữ theo ngôn ngữ đang dùng: bản dịch của ngôn ngữ chỉ định, nếu thiếu thì của
	 * ngôn ngữ mặc định, nếu vẫn thiếu thì chính chữ ghi chú. Kết quả là chữ thường
	 * (không phải HTML): hãy chèn bằng textContent.
	 * @param {string|number} id - mã nội dung, ví dụ 0xb12
	 * @param {string} [note] - chữ ghi chú cho lập trình viên, dùng khi chưa có bản dịch
	 * @param {Object} [data] - dữ liệu đổ vào các {{khoá}} trong bản dịch
	 * @returns {string}
	 * @example RC._(0xb12, 'Đã lưu')
	 * @example RC._(0xb14, 'Xin chào {{name}}', { name: 'Bông' })
	 */
	function say(id, note, data) {
		const found = lookup(id)
		if (found === null) missing(id)
		return fillText(found === null ? (note === undefined ? '' : String(note)) : found, data, false)
	}

	/**
	 * Dịch các chỗ _(id, "ghi chú") trong 1 đoạn chữ thường.
	 * @param {string} text
	 * @param {Object} [data]
	 * @returns {string}
	 */
	function sayAll(text, data) {
		return text.replace(new RegExp(MARK.source, 'g'), function (all, id, dq, sq) {
			return say(id, dq !== undefined ? dq : sq !== undefined ? sq : '', data)
		})
	}

	/** Thẻ không dịch phần bên trong: mã nguồn, nội dung đặc biệt, nội dung người dùng gõ trong textarea. */
	const NO_TRANSLATE = /^(SCRIPT|STYLE|CODE|PRE|TEXTAREA|NOSCRIPT|TEMPLATE)$/

	/** Thuộc tính được dịch trong HTML của trang (ngoài thuộc tính URL được kiểm tra riêng). */
	const TEXT_ATTRS = /^(title|alt|placeholder|label|aria-label|aria-description|aria-placeholder|aria-roledescription|aria-valuetext|data-rc-about)$/

	/**
	 * Các node do RC.drop / RC.swap tạo ra: đã được dịch lúc thả, và có thể chứa dữ liệu
	 * người dùng ({{khoá}}), nên RC.translate() không bao giờ dịch lại.
	 */
	const spoken = new WeakSet()

	/**
	 * Đánh dấu mọi node (cả node chữ) trong 1 fragment là do RC.drop tạo ra.
	 * @param {Node} root
	 */
	function markSpoken(root) {
		const walker = document.createTreeWalker(root, 0xffffffff)
		let n = walker.nextNode()
		while (n) {
			spoken.add(n)
			n = walker.nextNode()
		}
	}

	/**
	 * Phần tử có phải phần giao diện được phép dịch không: đáng tin, không do RC.drop
	 * tạo ra, không phải ô nhập liệu / vùng soạn thảo, không có translate="no".
	 * @param {Element} el
	 * @returns {boolean}
	 */
	function translatable(el) {
		if (spoken.has(el) || !isTrusted(el) || el.getAttribute('translate') === 'no') return false
		if (el.isContentEditable || el.hasAttribute('contenteditable')) return false
		return true
	}

	/**
	 * Dịch các chỗ _(id, "ghi chú") có sẵn trong HTML của trang (chữ và thuộc tính).
	 * Chỉ dịch giao diện, không dịch nội dung người dùng: bỏ qua phần tử chưa tin cậy
	 * (HTML chèn vào sau), phần tử do RC.drop tạo ra (đã dịch lúc thả, có thể chứa dữ liệu
	 * người dùng), ô nhập liệu (input, textarea, select, contenteditable), <code>, <pre>,
	 * <script>, <style> và phần tử có translate="no". Nội dung người dùng có sẵn trong
	 * HTML gốc do server chèn thì hãy bọc bằng translate="no".
	 * Chỉ đổi chữ, không tạo thẻ mới. Thuộc tính on*, style... không được dịch; thuộc tính
	 * URL chỉ nhận URL an toàn; value chỉ dịch ở nút (button, submit, reset).
	 * Dịch toàn trang thì thẻ <html> nhận lang.
	 * Mỗi chỗ chỉ dịch 1 lần; đổi ngôn ngữ bằng RC.lang() (tải lại trang).
	 * Component thả bằng RC.drop / RC.swap được dịch tự động, không cần gọi hàm này.
	 * @param {Element|string} [node=document.documentElement] - vùng cần dịch, hoặc id
	 * @param {Object} [data] - dữ liệu đổ vào các {{khoá}} trong bản dịch
	 * @returns {Promise<Element>} vùng đã dịch
	 * @example RC.configure({ defaultLang: 'vi', langPath: 'lang/' }); RC.translate()
	 */
	function translate(node, data) {
		const root = typeof node === 'string' ? document.getElementById(node) : node || document.documentElement
		return ready().then(function () {
			if (!root) throw fail('RC_NO_TARGET', 'không tìm thấy node ' + node + ' để dịch')
			const visit = function (n) {
				if (n.nodeType === 3) {
					if (!spoken.has(n) && n.data.indexOf('_(') >= 0) n.data = sayAll(n.data, data)
					return
				}
				if (n.nodeType !== 1 && n.nodeType !== 11) return
				if (n.nodeType === 1) {
					if (!translatable(n)) return
					const button = n.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(n.type)
					Array.prototype.slice.call(n.attributes).forEach(function (a) {
						if (a.value.indexOf('_(') < 0) return
						const name = a.name.toLowerCase()
						if (TEXT_ATTRS.test(name) || (button && name === 'value')) {
							n.setAttribute(a.name, sayAll(a.value, data))
						} else if (URL_ATTRS.test(name)) {
							const url = sayAll(a.value, data)
							if (safeUrl(escapeHtml(url))) {
								n.setAttribute(a.name, url)
							} else {
								report(fail('RC_UNSAFE_URL', name + '="' + url + '" không an toàn, đã thay bằng #rc-blocked'), { type: 'lang', name: name })
								n.setAttribute(a.name, '#rc-blocked')
							}
						}
					})
				}
				if (n.nodeType === 1 && NO_TRANSLATE.test(n.tagName)) return
				Array.prototype.slice.call(n.childNodes).forEach(visit)
			}
			visit(root)
			if (root === document.documentElement && langList()[0]) root.setAttribute('lang', langList()[0])
			return root
		})
	}

	/**
	 * Xem hoặc đổi ngôn ngữ. Đổi ngôn ngữ = lưu lựa chọn (localStorage) rồi tải lại trang,
	 * để mọi chỗ trên trang hiện cùng 1 ngôn ngữ.
	 * @param {string} [code] - mã ngôn ngữ, ví dụ 'en'; bỏ trống để xem ngôn ngữ đang dùng
	 * @param {boolean} [reload=true] - false = chỉ lưu lựa chọn, không tải lại (cho SPA:
	 *   các lần drop / swap sau sẽ dùng ngôn ngữ mới, chỗ đã dịch thì giữ nguyên)
	 * @returns {?string} ngôn ngữ đang dùng
	 * @throws {Error} RC_BAD_LANG khi mã ngôn ngữ không hợp lệ
	 * @example RC.lang()      // 'vi'
	 * @example RC.lang('en')  // chuyển sang tiếng Anh
	 */
	function lang(code, reload) {
		if (code === undefined) return currentLang()
		if (typeof code !== 'string' || !LANG_CODE.test(code)) {
			throw fail('RC_BAD_LANG', 'mã ngôn ngữ "' + code + '" không hợp lệ')
		}
		try {
			window.localStorage.setItem(LANG_KEY, code)
		} catch (e) {}
		if (reload !== false) {
			const url = new URL(window.location.href)
			if (url.searchParams.has('lang')) {
				url.searchParams.set('lang', code)
				window.location.href = url.href
			} else {
				window.location.reload()
			}
		} else {
			try {
				const url = new URL(window.location.href)
				if (url.searchParams.has('lang')) {
					url.searchParams.set('lang', code)
					window.history.replaceState(window.history.state, '', url.href)
				}
			} catch (e) {}
		}
		return currentLang()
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
	 * Trick có dùng được không (hàm, hoặc object có enforce).
	 * @param {*} t
	 * @returns {boolean}
	 */
	function usable(t) {
		return typeof t === 'function' || (!!t && typeof t === 'object' && typeof t.enforce === 'function')
	}

	/**
	 * Danh sách tên các Trick đang dùng được (RC.trick() và biến global Tricks / Spells).
	 * Hữu ích khi cần cho AI agent biết trang có những hành động nào.
	 * @returns {string[]} tên, xếp theo bảng chữ cái
	 * @example RC.tricks() // ['adopt', 'feed', 'release']
	 */
	function tricks() {
		const names = Object.keys(registry.tricks)
		const books = [typeof Tricks !== 'undefined' ? Tricks : null, typeof Spells !== 'undefined' ? Spells : null]
		books.forEach(function (book) {
			if (book && typeof book === 'object') {
				Object.keys(book).forEach(function (key) {
					if (names.indexOf(key) < 0) names.push(key)
				})
			}
		})
		return names
			.filter(function (name) {
				return usable(findTrick(name))
			})
			.sort()
	}

	/**
	 * Gọi thẳng 1 Trick bằng code, không cần sự kiện DOM. Dùng khi bọc Trick thành
	 * tool cho AI agent, hoặc gọi lại 1 hành động từ code khác.
	 * Instinct cùng tên chạy trước. Lỗi vẫn được cô lập và báo về onError, đồng thời
	 * Promise trả về bị reject để nơi gọi biết.
	 * Trick nhận (detail, event) với event là CustomEvent 'rc:perform' (không có target).
	 * @param {string} name - tên Trick
	 * @param {Object} [detail] - dữ liệu cho Trick, giống detail khi bấm
	 * @returns {Promise<*>} kết quả Trick trả về; reject với code RC_NO_TRICK nếu chưa có Trick
	 * @example await RC.perform('feed', { raccoon: 'raccoon-1' })
	 */
	function perform(name, detail) {
		const trickFn = findTrick(name)
		const instinctFn = findInstinct(name)
		if (!usable(trickFn) && typeof instinctFn !== 'function') {
			const error = fail('RC_NO_TRICK', 'chưa có Trick "' + name + '"')
			report(error, { type: 'trick', name: name })
			return Promise.reject(error)
		}
		const data = Object.assign({}, detail)
		const event = new CustomEvent('rc:perform', { detail: data })
		if (typeof instinctFn === 'function') guard(instinctFn, { type: 'instinct', name: name, event: event })
		if (!usable(trickFn)) return Promise.resolve(undefined)
		return new Promise(function (resolve) {
			resolve(typeof trickFn === 'function' ? trickFn(data, event) : trickFn.enforce(data, event))
		}).catch(function (error) {
			report(error, { type: 'trick', name: name, detail: data, event: event })
			throw error
		})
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
	 * @param {boolean} [onlyTrusted] - true = bỏ qua phần tử chưa được tin cậy
	 * @returns {?{node: Element, value: string}} node tìm được và giá trị thuộc tính
	 */
	function climbTo(node, attr, onlyTrusted) {
		const names = toList(attr)
		let n = node
		while (n && n.nodeType === 1 && n !== document.documentElement) {
			if (!onlyTrusted || isTrusted(n)) {
				for (let i = 0; i < names.length; i++) {
					const value = n.getAttribute(names[i])
					if (value) return { node: n, value: value }
				}
			}
			n = parentOf(n)
		}
		return null
	}

	/**
	 * Như climb, nhưng chỉ đọc từ phần tử đã được tin cậy.
	 * @param {Element} node
	 * @param {string|string[]} attr
	 * @returns {?string}
	 */
	function climbSafe(node, attr) {
		const hit = climbTo(node, attr, true)
		return hit ? hit.value : null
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
			// chỉ gom data-* của phần tử đáng tin, để HTML lạ không chen được dữ liệu vào detail
			const set = isTrusted(n) ? n.dataset || {} : {}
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
			if (!isTrusted(el) || el.tabIndex >= 0 || el.hasAttribute('tabindex') || el.isContentEditable) return
			el.setAttribute('tabindex', '0')
			if (!el.hasAttribute('role')) el.setAttribute('role', 'button')
		})
	}

	/** Xử lý toàn trang (gọi khi trang đã sẵn sàng). */
	function befriendPage() {
		befriend(document.body)
	}

	/* ---------------------------------------------------------------------
	 * Tin cậy: chỉ phần tử đáng tin mới kích hoạt được Trick
	 * ------------------------------------------------------------------- */

	/** Phần tử đáng tin: có trong HTML gốc của trang, do RC.drop / swap tạo ra, hoặc được RC.trust(). */
	const trusted = new WeakSet()
	/** Phần tử chưa tin cậy đã được báo (mỗi phần tử chỉ báo 1 lần). */
	const warned = new WeakSet()
	/** HTML gốc của trang đã được tin cậy chưa (chỉ làm 1 lần). */
	let pageTrusted = false

	/**
	 * Phần tử có đáng tin không.
	 * @param {Element} el
	 * @returns {boolean}
	 */
	function isTrusted(el) {
		return trusted.has(el)
	}

	/**
	 * Đánh dấu tin cậy 1 phần tử (hoặc fragment, shadow root) cùng mọi phần tử bên trong,
	 * kể cả Shadow DOM mở. Chỉ phần tử đáng tin mới kích hoạt được Trick và góp data-*
	 * vào detail, nên HTML lạ chèn vào trang (bình luận, nội dung AI sinh ra, widget...)
	 * không gọi được Trick của bạn.
	 * Phần tử có sẵn trong HTML gốc của trang và phần tử do RC.drop / RC.swap tạo ra được
	 * tin cậy tự động. Phần tử do code của bạn tự tạo (innerHTML, createElement,
	 * cloneNode, Shadow DOM của web component...) cần gọi RC.trust().
	 * Chỉ gọi RC.trust() cho HTML do chính bạn viết, không gọi cho nội dung người dùng.
	 * @param {Element|DocumentFragment|ShadowRoot|string} node - node, hoặc id của node
	 * @returns {*} chính node
	 * @example RC.trust(toolbar)                 // toolbar do code của bạn tạo
	 * @example RC.trust(this.shadowRoot)         // trong web component
	 */
	function trust(node) {
		const root = typeof node === 'string' ? document.getElementById(node) : node
		if (!root || typeof root.querySelectorAll !== 'function') return root
		const mark = function (el) {
			trusted.add(el)
			if (el.shadowRoot) trust(el.shadowRoot)
		}
		if (root.nodeType === 1) mark(root)
		root.querySelectorAll('*').forEach(mark)
		befriend(root)
		return root
	}

	/**
	 * Tin cậy HTML gốc của trang, đúng 1 lần lúc trang vừa dựng xong. Phần tử chèn vào
	 * sau đó (trừ qua RC.drop / RC.swap / RC.trust) không được tin cậy, kể cả khi
	 * gọi lại RC.wake().
	 */
	function trustPage() {
		if (!pageTrusted) {
			pageTrusted = true
			trust(document.documentElement)
		}
		befriendPage()
	}

	/**
	 * Báo (1 lần cho mỗi phần tử) rằng Trick trên phần tử chưa tin cậy đã bị bỏ qua.
	 * @param {Element} node
	 * @param {string} name - tên Trick
	 */
	function untrusted(node, name) {
		if (warned.has(node)) return
		warned.add(node)
		report(
			fail(
				'RC_UNTRUSTED',
				'bỏ qua Trick "' + name + '": phần tử không có trong HTML gốc, không do RC.drop tạo ra và chưa được RC.trust()'
			),
			{ type: 'trick', name: name, target: node }
		)
	}

	/**
	 * Chèn fragment vào node theo vị trí giống insertAdjacentHTML.
	 * @param {Element} node
	 * @param {InsertPosition} mode
	 * @param {DocumentFragment} fragment
	 */
	function insertAt(node, mode, fragment) {
		const where = String(mode).toLowerCase()
		if (where === 'beforeend') node.appendChild(fragment)
		else if (where === 'afterbegin') node.insertBefore(fragment, node.firstChild)
		else if (where === 'beforebegin') node.parentNode.insertBefore(fragment, node)
		else if (where === 'afterend') node.parentNode.insertBefore(fragment, node.nextSibling)
		else throw fail('RC_BAD_MODE', 'vị trí chèn "' + mode + '" không hợp lệ')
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
		if (!own || !isTrusted(node)) return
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
		// phần tử chưa tin cậy (HTML lạ) không gọi được Trick; leo tiếp tới phần tử đáng tin
		const seen = climbTo(node, config.trickAttribute)
		if (seen && !isTrusted(seen.node)) untrusted(seen.node, seen.value)
		const hit = seen && !isTrusted(seen.node) ? climbTo(node, config.trickAttribute, true) : seen
		if (!hit) return

		const name = hit.value
		const trickFn = findTrick(name)
		const instinctFn = findInstinct(name)

		let detail = {}
		if (trickFn && typeof trickFn === 'object' && trickFn.details) {
			Object.keys(trickFn.details).forEach(function (attr) {
				const value = climbSafe(node, attr)
				if (value !== null) detail[attr] = value
			})
		} else {
			const about = climbSafe(node, config.aboutAttribute)
			if (about !== null) detail.about = about.replace(/[\n\t]/g, '')
			config.defaultDetails.forEach(function (attr) {
				const value = climbSafe(node, attr)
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
			trickLabel(node) +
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

	/**
	 * Tên Trick dưới con trỏ cho bảng Mask, kèm cảnh báo nếu phần tử chưa tin cậy.
	 * @param {Element} node
	 * @returns {string}
	 */
	function trickLabel(node) {
		const hit = climbTo(node, config.trickAttribute)
		if (!hit) return '-'
		return hit.value + (isTrusted(hit.node) ? '' : ' ⚠ chưa tin cậy, Trick không chạy')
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
			document.addEventListener('DOMContentLoaded', trustPage, { once: true })
		} else {
			trustPage()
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
		den: den,

		// Đa ngữ
		_: say,
		translate: translate,
		lang: lang,
		ready: ready,

		// Paw
		trick: trick,
		instinct: instinct,
		forget: forget,
		trust: trust,
		tricks: tricks,
		perform: perform,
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
