# 🦝 Raccoon Piece

[![test](https://github.com/trungctr/raccoon-piece/actions/workflows/test.yml/badge.svg)](https://github.com/trungctr/raccoon-piece/actions/workflows/test.yml)

Thư viện front-end tí hon: tha component HTML về **hang**, để **bàn chân** nhạy bén lo phần sự kiện.

- **1 file**, không phụ thuộc thư viện nào, không cần build
- Nạp component HTML từ server, cất vào `localStorage`, đổ dữ liệu vào `{{biến}}`
- Gắn hành động bằng thuộc tính `data-rc-trick` trong HTML, không cần `addEventListener` cho từng nút
- **Cô lập lỗi**: một Trick hỏng không kéo theo các Trick khác
- Có bảng **Mask** soi node dưới con trỏ để gỡ lỗi giao diện

👉 **Demo:** https://trungctr.github.io/raccoon-piece/

## Vì sao là gấu mèo?

| Thành phần | Tên | Lý do |
|---|---|---|
| Phần nạp component | **Den** (hang) | Gấu mèo tha đồ về hang cất: component được tải về rồi cache lại |
| Phần bắt sự kiện | **Paw** (bàn chân) | Bàn chân gấu mèo rất nhạy: bắt sự kiện chạm, bấm |
| Hành động chính | **Trick** (mánh khoé) | Việc cần làm khi node được bấm |
| Hành động chạy trước | **Instinct** (bản năng) | Luôn chạy trước Trick cùng tên |
| Tải component | `forage` | Đi kiếm đồ: lấy trong hang hoặc tải từ server |
| Đổ dữ liệu | `wash` | Gấu mèo "rửa" thức ăn trước khi ăn |
| Thêm component | `drop` | Đặt món đồ vào chỗ |
| Thay component | `swap` | Dọn chỗ rồi đặt món mới |
| Xoá cache | `cleanDen` | Dọn hang |
| Quên hành động | `forget` | Quên mánh khoé đã học |
| Dò thuộc tính | `climb` | Leo ngược cây DOM |
| Bảng gỡ lỗi | `mask` | Vệt mặt nạ quanh mắt |
| Bật / tắt | `wake` / `sleep` | Thức dậy / đi ngủ |

## Cài đặt

**Nhúng thẳng từ GitHub Pages (dễ nhất):** chọn phiên bản ở trang **[Phiên bản](https://trungctr.github.io/raccoon-piece/#releases)**, bấm *Chép thẻ nhúng* rồi dán vào trang.

<!-- embed:start -->
Bản mới nhất v1.2.0:

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/1.2.0/raccoon-piece.js" integrity="sha384-diHC9nbpocNtTTHskmatELx+XRTzTHaH6/eLOCs700jXPOydmqGD52YN0uPiC2bo" crossorigin="anonymous"></script>
```
<!-- embed:end -->

Thư viện tạo biến global `RC` và tự chạy ngay.

| Link | Khi nào dùng |
|---|---|
| `https://trungctr.github.io/raccoon-piece/releases/<phiên bản>/raccoon-piece.js` | **Nên dùng.** Cố định theo phiên bản, không bao giờ đổi |
| `https://trungctr.github.io/raccoon-piece/raccoon-piece.js` | Luôn là bản mới nhất, hợp để thử nghiệm |
| `https://cdn.jsdelivr.net/gh/trungctr/raccoon-piece@v<phiên bản>/raccoon-piece.js` | Qua CDN jsDelivr |

Danh sách phiên bản kèm mã `sha384` cũng có dạng JSON tại [`releases/versions.json`](https://trungctr.github.io/raccoon-piece/releases/versions.json), và trên [GitHub Releases](https://github.com/trungctr/raccoon-piece/releases).

**Tải về:** lấy file `raccoon-piece.js` ở trang Phiên bản hoặc GitHub Releases rồi nhúng như file bình thường.

**Dùng với bundler** (Vite, webpack...): cài từ GitHub theo phiên bản rồi import. Gói có sẵn kiểu TypeScript.

```bash
npm install github:trungctr/raccoon-piece#v1.2.0
```

```js
import RC from 'raccoon-piece'
```

## Bắt đầu nhanh

**1. Tạo component** `components/user-card.html`:

```html
<div class="user" data-user-id="{{id}}">
	<b>{{name}}</b>
	<button data-rc-trick="greet" data-rc-about="Chào {{name}}">Chào</button>
</div>
```

**2. Thả component vào trang và dạy Trick:**

```html
<div id="list"></div>

<script src="raccoon-piece.js"></script>
<script>
	RC.drop('user-card', 'list', [
		{ id: 'u1', name: 'Lan' },
		{ id: 'u2', name: 'Minh' }
	])

	RC.trick('greet', (detail) => {
		// detail = { about: 'Chào Lan', userId: 'u1' }
		alert(detail.about)
	})
</script>
```

Vậy là đủ để dùng. Các phần dưới đây chỉ cần đọc khi bạn cần.

## Den: hang chứa component

| Hàm | Mô tả |
|---|---|
| `RC.drop(name, target, data?, mode?)` | Thả component vào `target` (id hoặc Element). `data` là object, hoặc **mảng** để thả nhiều bản. `mode`: `'beforeend'` (mặc định) hoặc `'afterbegin'` |
| `RC.swap(name, target, data?, mode?)` | Dọn trống `target` rồi thả component vào |
| `RC.forage(name)` | Lấy template: trong hang nếu có, không thì tải `componentPath + name + '.html'` |
| `RC.wash(template, data?, escape?)` | Thay `{{khoá}}` bằng dữ liệu |
| `RC.cleanDen(name?)` | Xoá 1 component khỏi hang, hoặc dọn cả hang nếu bỏ trống |

`drop` / `swap` trả về `Promise<Element>`, bị reject nếu lỗi. Các component được tải song song nhưng luôn được chèn vào cùng một `target` **đúng theo thứ tự gọi**.

**Template** chỉ có đúng một cú pháp `{{khoá}}`:

- `{{name}}`, `{{ name }}`: lấy `data.name`
- `{{user.name}}`: lấy dữ liệu lồng nhau `data.user.name`
- giá trị `null` / `undefined` thành chuỗi rỗng; khoá không có trong dữ liệu được giữ nguyên
- muốn lặp: truyền mảng vào `drop`; muốn ẩn hiện theo điều kiện: chuẩn bị sẵn dữ liệu (ví dụ `hidden: ok ? '' : 'hidden'`)

## Paw: bàn chân nhạy bén

Khai báo hành động ngay trong HTML:

```html
<article data-raccoon="r1" data-name="Bông">
	<button data-rc-trick="feed" data-rc-about="Cho Bông ăn">Cho ăn</button>
</article>
```

Khi bấm, Paw leo từ node được bấm ngược lên, tìm `data-rc-trick` gần nhất, rồi:

1. chạy **Instinct** cùng tên (không tham số), nếu có
2. chạy **Trick** cùng tên, nếu có

```js
RC.instinct('feed', () => counter++)

// Trick dạng hàm: nhận (detail, event)
const off = RC.trick('feed', (detail, event) => {
	// detail = { about: 'Cho Bông ăn', raccoon: 'r1', name: 'Bông' }
})
off() // gỡ khi không cần nữa

// Trick dạng object: chỉ dò đúng các thuộc tính khai báo trong details
RC.trick('feed', {
	details: { 'data-raccoon': '' },
	enforce: (detail) => console.log(detail['data-raccoon']) // 'r1'
})

// dạy nhiều Trick cùng lúc
RC.trick({ open: openFn, close: closeFn })

// quên hẳn 1 tên (cả Trick lẫn Instinct)
RC.forget('feed')
```

`detail` của Trick dạng hàm gồm:

- `about`: giá trị `data-rc-about` gần nhất
- mọi `data-*` (trừ `data-rc-*`) trên đường leo, tên dạng camelCase như `element.dataset`, node gần hơn được ưu tiên
- các thuộc tính liệt kê trong `config.defaultDetails`

Thuộc tính không tìm thấy thì **không có** trong `detail` (`undefined`), nên `if (detail.userId)` dùng được bình thường.

Mỗi tên chỉ có một Trick; đăng ký trùng tên thì bản mới thay bản cũ và có cảnh báo trong console. Paw cũng hoạt động với node nằm trong Shadow DOM (`mode: 'open'`), và không chặn sự kiện: các listener khác vẫn nhận được như bình thường.

Ngoài `RC.trick()` / `RC.instinct()`, bạn cũng có thể khai báo object global `Tricks` / `Instincts`:

```js
const Tricks = { feed: (detail) => {} }
const Instincts = { feed: () => {} }
```

| Hàm | Mô tả |
|---|---|
| `RC.trick(name, fn)` | Dạy 1 Trick, hoặc truyền object `{ tên: trick }`. Trả về `off()` |
| `RC.instinct(name, fn)` | Gắn 1 Instinct, hoặc truyền object `{ tên: hàm }`. Trả về `off()` |
| `RC.forget(name)` | Gỡ cả Trick và Instinct của 1 tên |
| `RC.climb(node, attr)` | Leo cây DOM lấy giá trị thuộc tính (`attr` là tên hoặc mảng tên), `null` nếu không có |
| `RC.wake()` / `RC.sleep()` | Gắn / gỡ Paw và Mask khỏi `document` |
| `RC.paw(event)` / `RC.mask(event)` | Hàm xử lý sự kiện, dùng khi muốn tự gắn |

### Mask

Đặt 1 node có id `rc-mask` (và CSS `position: absolute`) vào trang. Khi rê chuột, bảng hiện `data-rc-about`, tên Trick, thẻ, vị trí, kích thước của node dưới con trỏ. Tắt bằng `RC.configure({ mask: false })`.

## Cô lập lỗi

Mỗi Instinct, Trick và mỗi lần thả component đều chạy trong vùng cách ly:

- Instinct lỗi **không chặn** Trick cùng tên, Trick lỗi không ảnh hưởng các Trick khác
- Lỗi đồng bộ và lỗi của Trick `async` (Promise bị reject) đều được bắt
- Mọi lỗi được gửi về một chỗ là `config.onError`, tiện để ghi log hoặc gửi về server

```js
RC.configure({
	onError: (error, info) => {
		console.warn('Lỗi ở', info.type, info.name, error)
	}
})
```

## Cấu hình

Mọi tuỳ chọn đều có giá trị mặc định hợp lý, chỉ đổi khi cần:

```js
RC.configure({ componentPath: 'views/', cacheVersion: '2' })
```

| Khoá | Mặc định | Mô tả |
|---|---|---|
| `componentPath` | `'components/'` | Thư mục chứa component, tương đối theo trang hiện tại |
| `cacheVersion` | `''` | Phiên bản cache. Đổi giá trị này mỗi khi sửa component: bản cũ đã cất sẽ bị bỏ |
| `escape` | `false` | Mã hoá ký tự HTML trong dữ liệu trước khi đổ vào `{{khoá}}` |
| `onError` | in ra `console.error` | Hàm `(error, info)` nhận mọi lỗi. `info.type` là `'trick'`, `'instinct'` hoặc `'den'` |
| `trigger` | `'click'` | Sự kiện kích hoạt Paw (`'mousedown'`, `'pointerdown'`...). Với mousedown / pointerdown chỉ nhận chuột trái |
| `mask` | `true` | Bật / tắt Mask |
| `domain` | `null` | Domain chứa component. `null` = dùng biến global `defaultDomain` nếu có, không thì trang hiện tại. Component trỏ ra ngoài domain này bị chặn |
| `cache` | `true` | Cất component vào `localStorage` |
| `cachePrefix` | `'rc-den:'` | Tiền tố key cache. Key đầy đủ = tiền tố + phiên bản + URL của component |
| `minifyComponent` | `false` | Xoá `\n`, `\t` khỏi component trước khi cất |
| `trickAttribute` | `['data-rc-trick', 'comptTarget']` | Thuộc tính chứa tên Trick, dò theo thứ tự |
| `aboutAttribute` | `['data-rc-about', 'comptAbout']` | Thuộc tính mô tả hành động |
| `defaultDetails` | `[]` | Thuộc tính (không phải `data-*`) luôn đưa vào `detail` |
| `maskNodeId` | `'rc-mask'` | Id của node bảng Mask |
| `timeout` | `10000` | Thời gian tối đa (ms) để tải 1 component, quá thì huỷ và báo lỗi. `0` = chờ mãi |
| `keyboard` | `true` | Trick trên `<div>`, `<span>` tự nhận `tabindex`, `role="button"` và chạy được bằng Enter / Space |
| `log` | `false` | In log ra console |

## Lưu ý

- **Cache:** component đã cất sẽ không được tải lại. Mỗi lần sửa component, hãy đổi `cacheVersion`. Khi đang phát triển có thể đặt `cache: false`. Key cache chứa URL đầy đủ nên các dự án khác nhau trên cùng domain không đè cache nhau.
- **Bảo mật:** mặc định dữ liệu được đổ thẳng vào HTML. Nếu dữ liệu đến từ người dùng, hãy bật `escape: true`. Điều này càng quan trọng vì HTML bị chèn vào có thể mang `data-rc-trick` để gọi Trick của bạn.
- **Bàn phím:** Trick đặt trên `<button>`, `<a>` dùng được bằng bàn phím sẵn. Trick đặt trên `<div>`, `<span>`... được thư viện tự thêm `tabindex="0"`, `role="button"` khi nạp trang và sau mỗi lần `drop` / `swap`. Nếu bạn tự chèn HTML bằng cách khác, hãy tự thêm hai thuộc tính này.
- **Script trong component:** `<script>` nằm trong file component không được chạy (giới hạn của `insertAdjacentHTML`). Hãy viết logic thành Trick.
- **`file://`:** trình duyệt chặn `fetch` khi mở file trực tiếp, hãy chạy qua web server.
- **Chỉ chạy trên trình duyệt.** Khi `require` trong Node.js (ví dụ lúc render phía server), thư viện không làm gì cả.

## Tên cũ

Các tên cũ vẫn dùng được, để code viết theo API trước đó không phải sửa:

| Tên cũ | Tên mới |
|---|---|
| `addComponent` | `RC.drop` |
| `fetchComponent` | `RC.swap` |
| `loadComponent` | `RC.forage` |
| `render` | `RC.wash` |
| `clearComponentCache` | `RC.cleanDen` |
| `spell` / `Spells` | `RC.trick` / `Tricks` |
| `mantra` / `Mantras` | `RC.instinct` / `Instincts` |
| `observation` | `RC.climb` (bản cũ trả về `'n/a'` thay cho `null`) |
| `invoke` | `RC.paw` |
| `inspect` | `RC.mask` |
| `start` / `stop` | `RC.wake` / `RC.sleep` |
| `comptTarget` / `comptAbout` | `data-rc-trick` / `data-rc-about` |

`addComponent`, `fetchComponent`, `observation`, `invoke` cũng có sẵn dưới dạng hàm global.

## Phát triển

**Chạy demo ở máy:**

```bash
npx serve .
# hoặc
python -m http.server 8080
```

**Chạy test** (cần Chrome hoặc Chromium, không cần cài gói nào):

```bash
npm test
```

Hoặc mở `tests/test.html` qua web server để xem kết quả ngay trên trình duyệt. Test tự chạy trên GitHub Actions mỗi lần push, và kiểm tra luôn các bản trong `releases/` không bị sửa.

**Phát hành phiên bản mới:**

1. Sửa `VERSION` trong `raccoon-piece.js`, thêm mục `## x.y.z` vào [CHANGELOG.md](CHANGELOG.md)
2. Chạy `npm run release`: file được đóng gói vào `releases/x.y.z/`, cập nhật `versions.json` và `package.json`
3. Commit, push, rồi chạy lệnh `gh release create ...` được in ra để tạo GitHub Release

Trang Phiên bản tự cập nhật theo `versions.json`, không cần sửa HTML. Bản đã phát hành không bao giờ bị sửa, nên link nhúng cũ luôn dùng được.

**Cấu trúc repo:**

```
raccoon-piece.js          thư viện
raccoon-piece.d.ts        kiểu TypeScript
index.html                trang demo
demo/                     Trick, giao diện và component của demo
tests/                    bộ test (test.html, test.js, run.js)
releases/                 các bản đã phát hành và versions.json
tools/release.js          công cụ đóng gói phiên bản mới
```

Xem các thay đổi theo phiên bản trong [CHANGELOG.md](CHANGELOG.md).

## Giấy phép

[MIT](LICENSE) © 2022 TrungCTR ([trungctr.com](https://www.trungctr.com))
