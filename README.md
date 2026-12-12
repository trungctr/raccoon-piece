# 🦝 Raccoon Piece

Thư viện front-end tí hon: tha component HTML về **hang**, để **bàn chân** nhạy bén lo phần sự kiện.

- **1 file**, không phụ thuộc thư viện nào, không cần build
- Nạp component HTML từ server, cất vào `localStorage`, đổ dữ liệu vào `{{biến}}`
- Gắn hành động bằng thuộc tính `data-rc-trick` trong HTML, không cần `addEventListener` cho từng nút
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
| Dò thuộc tính | `climb` | Leo ngược cây DOM |
| Bảng gỡ lỗi | `mask` | Vệt mặt nạ quanh mắt |
| Bật / tắt | `wake` / `sleep` | Thức dậy / đi ngủ |

## Cài đặt

Tải [`raccoon-piece.js`](raccoon-piece.js) về rồi nhúng vào trang:

```html
<script src="raccoon-piece.js"></script>
```

Thư viện tạo object global `RC` (tên đầy đủ `RaccoonPiece`) và tự bật Paw ngay khi nạp.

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
	RC.drop('user-card', 'list', { id: 'u1', name: 'Lan' })

	RC.trick('greet', (detail, event) => {
		// detail = { about: 'Chào Lan', userId: 'u1' }
		alert(detail.about)
	})
</script>
```

## Den: hang chứa component

| Hàm | Mô tả |
|---|---|
| `RC.drop(name, target, data?, mode?)` | Thả component vào `target` (id hoặc Element). `mode`: `'beforeend'` (mặc định) hoặc `'afterbegin'`. Trả về `Promise<Element>`, bị reject nếu lỗi |
| `RC.swap(name, target, data?, mode?)` | Dọn trống `target` rồi thả component vào. Chỉ dọn khi component đã sẵn sàng nên giao diện không bị trống lúc chờ |
| `RC.forage(name)` | Lấy template: trong hang nếu có, không thì tải `componentPath + name + '.html'`. Gọi nhiều lần cùng lúc chỉ tải 1 lần |

Các component được tải song song, nhưng luôn được chèn vào cùng một `target` **đúng theo thứ tự gọi** `drop` / `swap`, kể cả khi file gọi sau tải xong trước.
| `RC.wash(template, data?, escape?)` | Thay `{{khoá}}` bằng `data[khoá]`. Khoá không có trong `data` được giữ nguyên |
| `RC.cleanDen(name?)` | Xoá 1 component khỏi hang, hoặc dọn cả hang nếu bỏ trống |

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

Mặc định Paw nghe sự kiện `click`, nên bấm Enter / Space trên `<button>`, `<a>` cũng kích hoạt được.

```js
RC.instinct('feed', () => counter++)

// Trick dạng hàm: nhận (detail, event)
RC.trick('feed', (detail, event) => {
	// detail = { about: 'Cho Bông ăn', raccoon: 'r1', name: 'Bông' }
})

// Trick dạng object: chỉ dò đúng các thuộc tính khai báo trong details
RC.trick('feed', {
	details: { 'data-raccoon': '' },
	enforce: (detail) => console.log(detail['data-raccoon']) // 'r1'
})

// dạy nhiều Trick cùng lúc
RC.trick({ open: openFn, close: closeFn })
```

`detail` của Trick dạng hàm gồm:

- `about`: giá trị `data-rc-about` gần nhất
- mọi `data-*` (trừ `data-rc-*`) trên đường leo, tên dạng camelCase như `element.dataset`, node gần hơn được ưu tiên
- các thuộc tính liệt kê trong `config.defaultDetails`

Thuộc tính không tìm thấy có giá trị `'n/a'`.

Ngoài `RC.trick()` / `RC.instinct()`, bạn cũng có thể khai báo object global `Tricks` / `Instincts`:

```js
const Tricks = { feed: (detail) => {} }
const Instincts = { feed: () => {} }
```

| Hàm | Mô tả |
|---|---|
| `RC.trick(name, fn)` | Dạy 1 Trick, hoặc truyền object `{ tên: trick }` |
| `RC.instinct(name, fn)` | Gắn 1 Instinct, hoặc truyền object `{ tên: hàm }` |
| `RC.climb(node, attr)` | Leo cây DOM lấy giá trị thuộc tính (`attr` là tên hoặc mảng tên), `'n/a'` nếu không có |
| `RC.wake()` / `RC.sleep()` | Gắn / gỡ Paw và Mask khỏi `document` |
| `RC.paw(event)` / `RC.mask(event)` | Hàm xử lý sự kiện, dùng khi muốn tự gắn |

### Mask

Đặt 1 node có id `rc-mask` (và CSS `position: absolute`) vào trang. Khi rê chuột, bảng hiện `data-rc-about`, tên Trick, thẻ, vị trí, kích thước của node dưới con trỏ. Tắt bằng `RC.configure({ mask: false })`.

## Cấu hình

```js
RC.configure({ componentPath: 'views/', cacheVersion: '2' })
```

| Khoá | Mặc định | Mô tả |
|---|---|---|
| `domain` | `null` | Domain chứa component. `null` = dùng biến global `defaultDomain` nếu có, không thì địa chỉ trang hiện tại |
| `componentPath` | `'components/'` | Thư mục chứa component, tương đối theo domain / trang hiện tại |
| `cache` | `true` | Cất component vào `localStorage` |
| `cacheVersion` | `''` | Phiên bản cache. Đổi giá trị này mỗi khi sửa component: bản cũ đã cất sẽ bị bỏ |
| `cachePrefix` | `'rc-den:'` | Tiền tố key cache. Key đầy đủ = tiền tố + phiên bản + URL của component |
| `minifyComponent` | `false` | Xoá `\n`, `\t` khỏi component trước khi cất |
| `escape` | `false` | Mã hoá ký tự HTML trong dữ liệu trước khi đổ vào `{{khoá}}` |
| `trigger` | `'click'` | Sự kiện kích hoạt Paw (`'mousedown'`, `'pointerdown'`...). Với mousedown / pointerdown chỉ nhận nút chuột chính |
| `trickAttribute` | `['data-rc-trick', 'comptTarget']` | Thuộc tính chứa tên Trick, dò theo thứ tự |
| `aboutAttribute` | `['data-rc-about', 'comptAbout']` | Thuộc tính mô tả hành động |
| `defaultDetails` | `[]` | Thuộc tính (không phải `data-*`) luôn đưa vào `detail` |
| `maskNodeId` | `'rc-mask'` | Id của node bảng Mask |
| `mask` | `true` | Bật / tắt Mask |
| `log` | `false` | In log ra console |
| `onError` | in ra `console.error` | Hàm `(error, info)` nhận mọi lỗi của Trick, Instinct, Den. `info.type` là `'trick'`, `'instinct'` hoặc `'den'`, `info.name` là tên |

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

`RC.drop` / `RC.swap` vừa báo lỗi về `onError` vừa trả về Promise bị reject, để bên gọi có thể `.catch()` khi cần.

## Lưu ý

- **Cache:** component đã cất sẽ không được tải lại. Mỗi lần sửa component, hãy đổi `cacheVersion` để người dùng nhận bản mới. Khi đang phát triển có thể đặt `cache: false`. Key cache có chứa URL đầy đủ của component nên các dự án khác nhau trên cùng domain (ví dụ nhiều repo trên `<tài-khoản>.github.io`) không đè cache nhau.
- **Bảo mật:** mặc định dữ liệu được đổ thẳng vào HTML. Nếu dữ liệu đến từ người dùng, hãy bật `escape: true` hoặc gọi `RC.wash(template, data, true)`.
- **Bàn phím:** nếu đổi `trigger` sang `'mousedown'` thì bấm Enter / Space không còn kích hoạt Trick. Trick đặt trên `<div>`, `<span>` cũng không nhận bàn phím, nên đặt trên `<button>` hoặc `<a>`.
- **`file://`:** trình duyệt chặn `fetch` khi mở file trực tiếp, hãy chạy qua web server.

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
| `observation` | `RC.climb` |
| `invoke` | `RC.paw` |
| `inspect` | `RC.mask` |
| `start` / `stop` | `RC.wake` / `RC.sleep` |
| `comptTarget` / `comptAbout` | `data-rc-trick` / `data-rc-about` |

`addComponent`, `fetchComponent`, `observation`, `invoke` cũng có sẵn dưới dạng hàm global.

## Chạy demo ở máy

```bash
npx serve .
# hoặc
python -m http.server 8080
```

Rồi mở `http://localhost:3000` (hoặc `:8080`).

## Đăng lên GitHub Pages

1. Đẩy repo lên GitHub
2. Vào **Settings → Pages**
3. Ở **Build and deployment**, chọn **Deploy from a branch**, nhánh `main`, thư mục `/ (root)`

Vài phút sau demo có ở `https://<tài-khoản>.github.io/<tên-repo>/`. Đường dẫn component là tương đối nên chạy được cả khi repo nằm trong thư mục con.

## Cấu trúc repo

```
raccoon-piece.js          thư viện
index.html                trang demo
demo/
  demo.js                 các Trick / Instinct của demo
  demo.css                giao diện demo
  den/                    component của demo
    raccoon-card.html
    paw-log-item.html
```

## Giấy phép

[MIT](LICENSE) © 2022 TrungCTR ([trungctr.com](https://www.trungctr.com))
