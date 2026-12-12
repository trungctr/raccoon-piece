// Kiểu TypeScript cho Raccoon Piece 1.2.0
// Dùng được cả khi nhúng bằng <script> (biến global RC) lẫn khi import qua bundler.

declare const RC: RC.API

declare namespace RC {
	/** Dữ liệu Trick nhận được: about + các data-* (camelCase) trên đường leo. */
	type Detail = { about?: string; [key: string]: string | undefined }

	/** Trick dạng hàm. */
	type TrickFn = (detail: Detail, event: Event) => unknown

	/** Trick dạng object: chỉ dò đúng các thuộc tính khai báo trong details. */
	interface TrickSpec {
		details: Record<string, unknown>
		enforce: (detail: Record<string, string | undefined>, event: Event) => unknown
	}

	type Trick = TrickFn | TrickSpec
	type Instinct = () => unknown

	/** Thông tin đi kèm mỗi lỗi gửi về onError. */
	interface ErrorInfo {
		type: 'trick' | 'instinct' | 'den'
		name: string
		target?: string | Element
		detail?: Detail
		event?: Event
	}

	interface Config {
		domain: string | null
		componentPath: string
		cache: boolean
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

	interface API {
		readonly version: string
		readonly config: Config
		configure(options: Partial<Config>): Config

		// Den
		forage(name: string): Promise<string>
		wash(template: string, data?: Data, escape?: boolean): string
		drop(name: string, target: Target, data?: Data | Data[], mode?: InsertPosition): Promise<Element>
		swap(name: string, target: Target, data?: Data | Data[], mode?: InsertPosition): Promise<Element>
		cleanDen(name?: string): void

		// Paw
		trick(name: string, trick: Trick): () => void
		trick(tricks: Record<string, Trick>): () => void
		instinct(name: string, instinct: Instinct): () => void
		instinct(instincts: Record<string, Instinct>): () => void
		forget(name: string): void
		climb(node: Element, attr: string | string[]): string | null
		paw(event: Event): void
		mask(event: MouseEvent): void
		wake(): void
		sleep(): void

		// tên cũ
		loadComponent: API['forage']
		render: API['wash']
		addComponent: API['drop']
		fetchComponent: API['swap']
		clearComponentCache: API['cleanDen']
		spell: API['trick']
		mantra: API['instinct']
		/** Bản cũ của climb: trả về 'n/a' thay cho null. */
		observation(node: Element, attr: string | string[]): string
		invoke: API['paw']
		inspect: API['mask']
		start: API['wake']
		stop: API['sleep']
	}
}

export = RC
export as namespace RC
