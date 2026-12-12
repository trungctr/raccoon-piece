# 🦝 Raccoon Piece

[![test](https://github.com/trungctr/raccoon-piece/actions/workflows/test.yml/badge.svg)](https://github.com/trungctr/raccoon-piece/actions/workflows/test.yml)

Thư viện front-end tí hon: tha component HTML về **hang**, để **bàn chân** nhạy bén lo phần sự kiện.

- **1 file**, không phụ thuộc thư viện nào, không cần build
- Nạp component HTML từ server, cất vào hang (bộ nhớ hoặc `localStorage`), đổ dữ liệu vào `{{biến}}` và tự mã hoá HTML cho an toàn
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

## Triết lý

Raccoon Piece là **thư viện**, không phải framework. Nó làm vài việc nhỏ cho tốt rồi tránh đường cho bạn.

1. **Nhỏ và đủ dùng.** Một file, không phụ thuộc, không cần build. Đọc hết mã nguồn trong một buổi chiều.
2. **HTML là HTML, JS là JS.** Template chỉ có `{{khoá}}` và `{{{khoá}}}`. Vòng lặp, điều kiện, tính toán bạn viết bằng JavaScript bạn đã biết, không phải học thêm ngôn ngữ template nào.
3. **Không bó buộc.** Không chiếm cả trang, không đặt luật về cấu trúc dự án. Dùng chung được với bất kỳ code nào, và có thể chỉ dùng Den hoặc chỉ dùng Paw.
4. **An toàn mặc định.** Dữ liệu được mã hoá HTML, component chỉ tải từ domain được phép, Trick lỗi không kéo theo phần còn lại.
5. **Không phá thứ đang chạy.** Link nhúng theo phiên bản không bao giờ đổi, tên cũ vẫn dùng được.

**Những thứ Raccoon Piece sẽ không có:** vòng lặp hay điều kiện trong template, virtual DOM, quản lý state, router, bước build. Khi cần những thứ đó, hãy dùng JavaScript thuần hoặc một thư viện chuyên cho việc ấy; Raccoon Piece vẫn chạy cạnh chúng được.

## Cài đặt

**Nhúng thẳng từ GitHub Pages (dễ nhất):** chọn phiên bản ở trang **[Phiên bản](https://trungctr.github.io/raccoon-piece/#releases)**, bấm *Chép thẻ nhúng* rồi dán vào trang.

<!-- embed:start -->
Bản mới nhất v2.2.0:

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/2.2.0/raccoon-piece.js" integrity="sha384-iGxptJWa7YEoDPBWrQ6eZvdn/YGWZPpg+/z3jmoNczSK2UC8Zmo75n2heS9eo8Wx" crossorigin="anonymous"></script>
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
npm install github:trungctr/raccoon-piece#v2.2.0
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
| `RC.den(options)` | Tạo 1 hang riêng cho 1 khu vực của trang (từ 2.1.0), xem mục [Nhiều den](#nhiều-den-trang-lớn-nhiều-khu-vực) |

`drop` / `swap` trả về `Promise<Element>`, bị reject nếu lỗi. Các component được tải song song nhưng luôn được chèn vào cùng một `target` **đúng theo thứ tự gọi**.

**Template** chỉ có hai cú pháp:

- `{{name}}`, `{{ name }}`: lấy `data.name`, **tự mã hoá HTML** nên an toàn với dữ liệu người dùng
- `{{{name}}}`: chèn nguyên HTML, chỉ dùng với dữ liệu bạn tin tưởng
- `{{user.name}}`: lấy dữ liệu lồng nhau `data.user.name`
- giá trị `null` / `undefined` thành chuỗi rỗng; khoá không có trong dữ liệu được giữ nguyên
- muốn lặp: truyền mảng vào `drop`; muốn ẩn hiện theo điều kiện: chuẩn bị sẵn dữ liệu (ví dụ `hidden: ok ? '' : 'hidden'`)

## Nhiều den: trang lớn, nhiều khu vực

Trang lớn thường có nhiều khu vực: trang quản trị, cửa hàng, blog... Mỗi khu vực có thể lấy component từ thư mục hoặc domain riêng, với cách cất riêng. Từ bản **2.1.0**, `RC.den()` tạo cho mỗi khu vực một hang riêng:

```js
const admin = RC.den({ name: 'admin', componentPath: 'admin/components/' })
const shop = RC.den({
  name: 'shop',
  domain: 'https://cdn.example.com/',
  componentPath: 'shop/',
  cache: 'local',
  cacheVersion: '3'
})

admin.drop('user-table', 'main', users)
shop.swap('cart', 'sidebar', cart)
shop.cleanDen() // chỉ dọn hang của shop, admin không bị ảnh hưởng
```

- Mỗi den có `name`, `drop`, `swap`, `forage`, `wash`, `cleanDen`, dùng giống hệt các hàm cùng tên của `RC`.
- Den đặt riêng được `name`, `domain`, `componentPath`, `allow`, `cache`, `cacheVersion`, `minifyComponent`, `escape`, `timeout`. Tuỳ chọn nào không ghi thì lấy theo `RC.configure()`.
- `name` là phạm vi của den: cache, việc bỏ bản cũ khi đổi `cacheVersion` và `cleanDen` chỉ tác động trong phạm vi này, nên các den có `cacheVersion` khác nhau không xoá cache của nhau. Lỗi gửi về `onError` có thêm `info.den`. Không ghi `name` thì den lấy địa chỉ thư mục component làm tên. Hai den trùng tên dùng chung một hang.
- `RC.drop`, `RC.swap`... vẫn dùng như cũ, chính là den mặc định đọc theo `RC.configure()`. `RC.cleanDen()` không có tham số thì dọn hang của mọi den.
- Paw (Trick, Instinct, Mask) vẫn dùng chung cho cả trang. Muốn chia Trick theo khu vực, xem cách đặt tiền tố ở mục dưới.

### Khoá den: chỉ tải đúng thư mục / component được phép

Từ bản **2.2.0**, mỗi den bị khoá trong thư mục `componentPath` của nó, và không có cách nào tắt khoá này:

- Tên component chỉ gồm chữ, số, `_ - .` và `/` giữa các thư mục. Tên có `..`, `/` ở đầu, `?`, `#`, `%`, `\`, `:`, khoảng trắng, hoặc không phải chuỗi đều bị chặn trước khi tải.
- Địa chỉ cuối cùng phải nằm trong thư mục component, kể cả khi server chuyển hướng.
- Muốn chặt hơn nữa, khai báo `allow`: chỉ các component / thư mục con trong danh sách mới được tải. Mục kết thúc bằng `/` (hoặc `/*`) là cả thư mục, còn lại là đúng 1 component.

```js
// cách viết ngắn: chỉ truyền các thư mục / component được phép
const admin = RC.den('admin/', 'shared/button')
admin.drop('admin/user-table', 'main', users) // được
admin.drop('shop/cart', 'main')               // bị chặn, báo về onError

// hoặc kèm cài đặt khác
const shop = RC.den({ name: 'shop', componentPath: 'shop/', allow: ['cart', 'product-card'] })

// allow trong RC.configure áp dụng cho RC.drop / RC.swap
RC.configure({ allow: ['user-card', 'widgets/'] })
```

Danh sách `allow` của den được chép và khoá lại ngay khi tạo, nên sửa mảng gốc về sau cũng không nới được den. Nếu tên component lấy từ dữ liệu người dùng (URL, `data-*`...), nên luôn dùng `allow`.

### Không dùng RC.den: cách làm trên bản 2.0

Nếu vẫn dùng bản 2.0, hoặc thích giữ mọi thứ trong một hang, có 3 cách dưới đây. Chọn cách nào là tuỳ bạn, và có thể dùng kết hợp.

**1. Thư mục con trong tên component.** Đơn giản nhất và đủ cho hầu hết trang:

```js
RC.configure({ componentPath: 'components/' })
RC.drop('admin/user-table', 'main', users) // components/admin/user-table.html
RC.drop('shop/cart', 'sidebar', cart)      // components/shop/cart.html
RC.cleanDen('shop/cart')                   // bỏ riêng 1 component
```

Hạn chế: mọi khu vực chung một domain, một cách cất và một `cacheVersion`.

**2. Đổi cấu hình ngay trước khi thả.** Dùng khi các khu vực nằm ở thư mục hoặc domain khác nhau:

```js
function inDen(options, fn) {
  const saved = Object.assign({}, RC.config)
  RC.configure(options)
  try {
    return fn()
  } finally {
    RC.configure(saved)
  }
}

inDen({ componentPath: 'admin/components/' }, () => RC.drop('user-table', 'main', users))
inDen({ domain: 'https://cdn.example.com/', componentPath: 'shop/' }, () => RC.drop('cart', 'sidebar', cart))
```

Bên trong `fn` chỉ gọi đồng bộ (không `await` trước `drop`). Địa chỉ component, `cache` và `timeout` được đọc ngay lúc gọi. Còn `escape` và `minifyComponent` được đọc lúc chèn, nên hãy để hai giá trị này giống nhau giữa các khu vực. Nếu dùng `cache: 'local'`, mọi khu vực phải chung một `cacheVersion`: ở bản 2.0, đổi `cacheVersion` sẽ xoá cache của các phiên bản khác. Lỗi này đã được sửa ở 2.1.0.

**3. Đặt tiền tố cho tên Trick.** Cách này vẫn đúng ở bản 2.1, vì Paw luôn dùng chung cho cả trang:

```js
const offAdmin = RC.trick({
  'admin:save': (d) => save(d.id),
  'admin:remove': (d) => remove(d.id)
})
// <button data-rc-trick="admin:save" data-id="7">Lưu</button>

offAdmin() // rời khu admin: gỡ cả nhóm Trick, hoặc RC.forget('admin:save') gỡ từng cái
```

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
| `RC.legacy()` | Chế độ tương thích 1.x: hàm global cũ và thuộc tính `comptTarget` / `comptAbout` |
| `RC.climb(node, attr)` | Leo cây DOM lấy giá trị thuộc tính (`attr` là tên hoặc mảng tên), `null` nếu không có |
| `RC.wake()` / `RC.sleep()` | Gắn / gỡ Paw và Mask khỏi `document` |
| `RC.paw(event)` / `RC.mask(event)` | Hàm xử lý sự kiện, dùng khi muốn tự gắn |

### Mask

Công cụ gỡ lỗi, mặc định tắt. Đặt 1 node có id `rc-mask` (và CSS `position: absolute`) vào trang rồi bật bằng `RC.configure({ mask: true })`. Khi rê chuột, bảng hiện `data-rc-about`, tên Trick, thẻ, vị trí, kích thước của node dưới con trỏ.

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
RC.configure({ componentPath: 'views/', mask: true })
```

| Khoá | Mặc định | Mô tả |
|---|---|---|
| `componentPath` | `'components/'` | Thư mục chứa component, tương đối theo trang hiện tại. Component chỉ được tải từ bên trong thư mục này |
| `allow` | `null` | Danh sách component / thư mục con được phép, ví dụ `['user-card', 'admin/']`. `null` = mọi component trong `componentPath` |
| `cache` | `'memory'` | Nơi cất component: `'memory'` (bộ nhớ của trang), `'local'` (`localStorage`, dùng lại giữa các lần mở trang) hoặc `false` |
| `escape` | `true` | Mã hoá ký tự HTML trong `{{khoá}}`. `{{{khoá}}}` luôn chèn nguyên HTML |
| `onError` | in ra `console.error` | Hàm `(error, info)` nhận mọi lỗi. `info.type` là `'trick'`, `'instinct'` hoặc `'den'` |
| `trigger` | `'click'` | Sự kiện kích hoạt Paw (`'mousedown'`, `'pointerdown'`...). Với mousedown / pointerdown chỉ nhận chuột trái |
| `mask` | `false` | Bật / tắt Mask |
| `domain` | `null` | Domain chứa component. `null` = dùng biến global `defaultDomain` nếu có, không thì trang hiện tại. Component trỏ ra ngoài domain này bị chặn |
| `cacheVersion` | `''` | Phiên bản cache `'local'`. Đổi giá trị này mỗi khi sửa component: bản cũ đã cất sẽ bị bỏ |
| `cachePrefix` | `'rc-den:'` | Tiền tố key cache. Key đầy đủ gồm tiền tố, tên den, phiên bản và URL của component |
| `minifyComponent` | `false` | Xoá `\n`, `\t` khỏi component trước khi cất |
| `trickAttribute` | `'data-rc-trick'` | Thuộc tính chứa tên Trick (một tên, hoặc mảng tên dò theo thứ tự) |
| `aboutAttribute` | `'data-rc-about'` | Thuộc tính mô tả hành động |
| `defaultDetails` | `[]` | Thuộc tính (không phải `data-*`) luôn đưa vào `detail` |
| `maskNodeId` | `'rc-mask'` | Id của node bảng Mask |
| `timeout` | `10000` | Thời gian tối đa (ms) để tải 1 component, quá thì huỷ và báo lỗi. `0` = chờ mãi |
| `keyboard` | `true` | Trick trên `<div>`, `<span>` tự nhận `tabindex`, `role="button"` và chạy được bằng Enter / Space |
| `log` | `false` | In log ra console |

## Lưu ý

- **Cache:** mặc định component chỉ được giữ trong bộ nhớ của trang, mở trang mới thì tải lại (trình duyệt vẫn tự cache theo HTTP), nên sửa component là người dùng thấy ngay. Nếu muốn cất lâu dài, đặt `cache: 'local'` và nhớ đổi `cacheVersion` mỗi lần sửa component. Key cache chứa tên den và URL đầy đủ, nên các den và các dự án khác nhau trên cùng domain không đè cache nhau.
- **Bảo mật:** `{{khoá}}` luôn được mã hoá HTML. Chỉ dùng `{{{khoá}}}` (hoặc `escape: false`) với dữ liệu bạn tin tưởng, vì HTML lạ chèn vào trang có thể mang `data-rc-trick` để gọi Trick của bạn. Component chỉ được tải từ đúng domain và thư mục được phép; tên component lạ (`../`, `?`, `#`...) bị chặn. Nếu tên component lấy từ dữ liệu người dùng, hãy khai báo `allow`.
- **Bàn phím:** Trick đặt trên `<button>`, `<a>` dùng được bằng bàn phím sẵn. Trick đặt trên `<div>`, `<span>`... được thư viện tự thêm `tabindex="0"`, `role="button"` khi nạp trang và sau mỗi lần `drop` / `swap`. Nếu bạn tự chèn HTML bằng cách khác, hãy tự thêm hai thuộc tính này.
- **Script trong component:** `<script>` nằm trong file component không được chạy (giới hạn của `insertAdjacentHTML`). Hãy viết logic thành Trick.
- **`file://`:** trình duyệt chặn `fetch` khi mở file trực tiếp, hãy chạy qua web server.
- **Chỉ chạy trên trình duyệt.** Khi `require` trong Node.js (ví dụ lúc render phía server), thư viện không làm gì cả.

## Nâng cấp từ 1.x lên 2.0

Bản 2.0 đổi 4 giá trị mặc định cho an toàn và gọn hơn:

| Thay đổi | Muốn giữ như 1.x |
|---|---|
| `{{khoá}}` tự mã hoá HTML | dùng `{{{khoá}}}` cho chỗ cần chèn HTML, hoặc `escape: false` |
| Cache mặc định chỉ trong bộ nhớ | `cache: 'local'` (kèm `cacheVersion`) |
| Mask mặc định tắt | `mask: true` |
| Không tự tạo hàm global cũ và không nhận `comptTarget` / `comptAbout` | gọi `RC.legacy()` |

Giữ nguyên toàn bộ hành vi 1.x chỉ với 2 dòng:

```js
RC.legacy()
RC.configure({ escape: false, cache: 'local', mask: true })
```

Hoặc tiếp tục dùng link nhúng của bản 1.x: link theo phiên bản không bao giờ thay đổi.

## Nâng cấp từ 2.1 lên 2.2

Bản 2.2 ưu tiên an toàn: component chỉ được tải từ bên trong `componentPath`, và không có tuỳ chọn nào để tắt. Hầu hết dự án không phải sửa gì. Chỉ cần đổi nếu bạn đang:

| Đang dùng | Cách sửa |
|---|---|
| Tên component có `../`, ví dụ `RC.drop('../shared/x', ...)` | Tạo den cho thư mục đó: `RC.den({ componentPath: 'shared/' }).drop('x', ...)` |
| Tên có khoảng trắng hoặc ký tự đặc biệt | Đổi tên file, chỉ dùng chữ, số, `_ - .` |
| Tên không phải chuỗi (số, `null`) | Truyền chuỗi |

Nếu cần cách nạp component thoải mái như trước, hãy tiếp tục dùng link nhúng của bản 2.1.0. Link theo phiên bản không bao giờ thay đổi.

## Tên cũ

Các tên cũ vẫn dùng được trên `RC`, để code viết theo API trước đó không phải sửa:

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

Các hàm global `addComponent`, `fetchComponent`, `observation`, `invoke` và thuộc tính `comptTarget` / `comptAbout` chỉ có sau khi gọi `RC.legacy()`.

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
demo/                     Trick, giao diện và component của demo (den/ và chat/ là 2 hang)
tests/                    bộ test (test.html, test.js, run.js)
releases/                 các bản đã phát hành và versions.json
tools/release.js          công cụ đóng gói phiên bản mới
```

Xem các thay đổi theo phiên bản trong [CHANGELOG.md](CHANGELOG.md).

## Giấy phép

[MIT](LICENSE) © 2022 TrungCTR ([trungctr.com](https://www.trungctr.com))
