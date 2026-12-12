// Kiểu TypeScript cho Raccoon Piece 3.1.0
// Dùng được cả khi nhúng bằng <script> (biến global RC) lẫn khi import qua bundler.

declare const RC: RC.API

declare namespace RC {
	/** Dữ liệu Trick nhận được: about + các data-* (camelCase) trên đường leo. */
	type Detail = { about?: string; [key: string]: string | undefined }

	/** Trick dạng hàm. Khi gọi bằng RC.perform, event là CustomEvent 'rc:perform'. */
	type TrickFn = (detail: Detail, event: Event) => unknown

	/** Trick dạng object: chỉ dò đúng các thuộc tính khai báo trong details. */
	interface TrickSpec {
		details: Record<string, unknown>
		enforce: (detail: Record<string, string | undefined>, event: Event) => unknown
	}

	type Trick = TrickFn | TrickSpec
	type Instinct = () => unknown

	/** Mã lỗi cố định của thư viện (error.code). */
	type ErrorCode =
		| 'RC_NAME_BLOCKED'
		| 'RC_NOT_ALLOWED'
		| 'RC_OUT_OF_DOMAIN'
		| 'RC_OUT_OF_PATH'
		| 'RC_HTTP'
		| 'RC_TIMEOUT'
		| 'RC_NO_TARGET'
		| 'RC_BAD_MODE'
		| 'RC_UNSAFE_URL'
		| 'RC_UNSAFE_TEMPLATE'
		| 'RC_UNTRUSTED'
		| 'RC_NO_TRICK'
		| 'RC_NO_TRANSLATION'
		| 'RC_BAD_LANG'

	/** Lỗi do thư viện tạo ra. */
	interface RCError extends Error {
		code: ErrorCode
		/** Mã HTTP, khi code là RC_HTTP. */
		status?: number
	}

	/** Thông tin đi kèm mỗi lỗi gửi về onError. */
	interface ErrorInfo {
		type: 'trick' | 'instinct' | 'den' | 'wash' | 'lang'
		name: string
		target?: string | Element
		/** Tên den (khi lỗi xảy ra trong 1 den tạo bằng RC.den). */
		den?: string
		detail?: Detail
		event?: Event
	}

	interface Config {
		domain: string | null
		/** Thư mục chứa component; chỉ component bên trong thư mục này mới được tải. */
		componentPath: string
		/** Component / thư mục con được phép, ví dụ ['user-card', 'admin/']; null = mọi component trong componentPath. */
		allow: string[] | null
		/** Thư mục chứa file .lang. */
		langPath: string
		/** Ép 1 ngôn ngữ; null = theo ?lang=, lựa chọn đã lưu, rồi defaultLang. */
		lang: string | null
		/** Ngôn ngữ mặc định; null = chưa dùng đa ngữ. */
		defaultLang: string | null
		/** 'memory' (mặc định), 'local' (localStorage) hoặc false. true = 'local'. */
		cache: 'memory' | 'local' | boolean
		cacheVersion: string
		cachePrefix: string
		minifyComponent: boolean
		escape: boolean
		trigger: string
		trickAttribute: string | string[]
		aboutAttribute: string | string[]
		defaultDetails: string[]
		maskNodeId: string
		mask: boolean
		log: boolean
		/** Thời gian tối đa (ms) để tải 1 component; 0 = chờ mãi. */
		timeout: number
		/** Cho Trick trên div / span dùng được bằng bàn phím. */
		keyboard: boolean
		onError: (error: unknown, info: ErrorInfo) => void
	}

	type Data = Record<string, unknown>
	type Target = string | Element

	/** Cài đặt riêng của 1 den; tuỳ chọn không ghi thì lấy theo RC.configure(). */
	interface DenOptions {
		/** Tên den: phạm vi của cache và cleanDen, hiện trong lỗi. Mặc định là địa chỉ thư mục component. */
		name?: string
		domain?: string | null
		componentPath?: string
		/** Chỉ cho tải các component / thư mục con này ('admin/' hoặc 'admin/*' = cả thư mục). */
		allow?: string[] | null
		cache?: 'memory' | 'local' | boolean
		cacheVersion?: string
		minifyComponent?: boolean
		escape?: boolean
		timeout?: number
	}

	/** Một hang riêng, tạo bằng RC.den(). */
	interface Den {
		readonly name: string
		forage(name: string): Promise<string>
		wash(template: string, data?: Data, escape?: boolean): string
		drop(name: string, target: Target, data?: Data | Data[], mode?: InsertPosition): Promise<Element>
		swap(name: string, target: Target, data?: Data | Data[], mode?: InsertPosition): Promise<Element>
		/** Chỉ dọn hang của den này. */
		cleanDen(name?: string): void
	}

	interface API {
		readonly version: string
		readonly config: Config
		configure(options: Partial<Config>): Config

		// Den
		forage(name: string): Promise<string>
		/** Đổ dữ liệu vào template; chặn URL nguy hiểm, ném RC_UNSAFE_TEMPLATE khi {{khoá}} ở chỗ không an toàn. */
		wash(template: string, data?: Data, escape?: boolean): string
		drop(name: string, target: Target, data?: Data | Data[], mode?: InsertPosition): Promise<Element>
		swap(name: string, target: Target, data?: Data | Data[], mode?: InsertPosition): Promise<Element>
		/** Bỏ 1 component khỏi den mặc định; bỏ trống để dọn hang của mọi den. */
		cleanDen(name?: string): void
		// Đa ngữ
		/** Chữ giao diện theo ngôn ngữ đang dùng (chữ thường, không phải HTML). */
		_(id: number | string, note?: string, data?: Data): string
		/** Dịch các chỗ _(id, "ghi chú") trong HTML gốc của trang; chỉ dịch giao diện. */
		translate(node?: Element | string, data?: Data): Promise<Element>
		/** Ngôn ngữ đang dùng. */
		lang(): string | null
		/** Đổi ngôn ngữ: lưu lựa chọn rồi tải lại trang (reload = false: chỉ lưu). */
		lang(code: string, reload?: boolean): string | null
		/** Chờ file ngôn ngữ tải xong. */
		ready(): Promise<void>

		/** Tạo 1 hang riêng cho 1 khu vực của trang. */
		den(options?: DenOptions): Den
		/** Tạo 1 hang chỉ tải được các thư mục / component được liệt kê: RC.den('admin/', 'shared/button'). */
		den(...allow: [string, ...string[]]): Den

		// Paw
		trick(name: string, trick: Trick): () => void
		trick(tricks: Record<string, Trick>): () => void
		instinct(name: string, instinct: Instinct): () => void
		instinct(instincts: Record<string, Instinct>): () => void
		forget(name: string): void
		/** Tin cậy HTML do code của bạn tự chèn: chỉ phần tử đáng tin mới gọi được Trick. */
		trust<T extends Element | DocumentFragment>(node: T): T
		trust(id: string): Element | null
		/** Tên các Trick đang dùng được. */
		tricks(): string[]
		/** Gọi thẳng 1 Trick bằng code; reject (kèm onError) khi Trick lỗi hoặc chưa có (RC_NO_TRICK). */
		perform(name: string, detail?: Record<string, unknown>): Promise<unknown>
		/** Chế độ tương thích 1.x: hàm global cũ và thuộc tính comptTarget / comptAbout. */
		legacy(): API
		climb(node: Element, attr: string | string[]): string | null
		paw(event: Event): void
		mask(event: MouseEvent): void
		wake(): void
		sleep(): void

		// tên cũ
		/** @deprecated dùng forage */
		loadComponent: API['forage']
		/** @deprecated dùng wash */
		render: API['wash']
		/** @deprecated dùng drop */
		addComponent: API['drop']
		/** @deprecated dùng swap */
		fetchComponent: API['swap']
		/** @deprecated dùng cleanDen */
		clearComponentCache: API['cleanDen']
		/** @deprecated dùng trick */
		spell: API['trick']
		/** @deprecated dùng instinct */
		mantra: API['instinct']
		/** @deprecated dùng climb (bản cũ trả về 'n/a' thay cho null) */
		observation(node: Element, attr: string | string[]): string
		/** @deprecated dùng paw */
		invoke: API['paw']
		/** @deprecated dùng mask */
		inspect: API['mask']
		/** @deprecated dùng wake */
		start: API['wake']
		/** @deprecated dùng sleep */
		stop: API['sleep']
	}
}

export = RC
export as namespace RC
