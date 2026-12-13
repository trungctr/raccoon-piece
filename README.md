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
Bản mới nhất v3.1.0:

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/3.1.0/raccoon-piece.js" integrity="sha384-uMbch1xau/YSwXiDW6WyiROFHvovC00RDxo9YgPsa65Iu73eef8jfOWJ1KObWrvi" crossorigin="anonymous"></script>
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
npm install github:trungctr/raccoon-piece#v3.1.0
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

Từ bản **3.0.0**, `wash` biết mỗi `{{khoá}}` đang nằm ở đâu trong HTML và luôn chặn những chỗ mà chỉ mã hoá HTML là chưa đủ:

| Vị trí | Kết quả |
|---|---|
| Thuộc tính URL (`href`, `src`, `action`, `formaction`...) | Chỉ nhận đường dẫn tương đối, `http(s):`, `mailto:`, `tel:`, `sms:`, `data:image/`. URL khác (`javascript:`...) thành `#rc-blocked` và báo về `onError` (`RC_UNSAFE_URL`) |
| Thuộc tính `on*` (`onclick="go('{{id}}')"`) | Báo lỗi `RC_UNSAFE_TEMPLATE`: hãy dùng Trick |
| Giá trị không có dấu nháy (`title={{x}}`) | Báo lỗi `RC_UNSAFE_TEMPLATE`: hãy viết `title="{{x}}"` |
| Trong thẻ nhưng ngoài giá trị (`<div {{x}}>`) | Báo lỗi `RC_UNSAFE_TEMPLATE` |

Kiểm tra URL áp dụng cho cả `{{{khoá}}}`. Các lỗi `RC_UNSAFE_TEMPLATE` chỉ áp dụng cho `{{khoá}}` được mã hoá, vì `{{{khoá}}}` là dữ liệu bạn đã tin tưởng.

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

## Đa ngữ: một trang, nhiều ngôn ngữ

Từ bản **3.1.0**, viết giao diện một lần cho mọi ngôn ngữ. Chỗ cần dịch viết dạng `_(mã, "ghi chú")`:

```html
<button data-rc-trick="save" title="_(0xb13,'Lưu bài viết')">_(0xb12,"Lưu")</button>
<p>_(0xb14,"Xin chào {{name}}, bạn có {{count}} tin mới")</p>
```

- `0xb12` là **mã nội dung**, không phân biệt hoa thường (`0xB12`, `0x0b12` cũng là một).
- Chữ trong ngoặc chỉ là **ghi chú cho lập trình viên**, viết bằng ngôn ngữ nào cũng được. Chữ này chỉ hiện ra khi không ngôn ngữ nào có bản dịch.
- Trong thuộc tính, dùng nháy ngược với nháy của thuộc tính: `title="_(0xb13,'...')"`.

Bản dịch nằm trong file `<mã ngôn ngữ>.lang`, mỗi dòng một câu:

```text
# lang/en.lang
0xb12 = Save
0xb13 = Save post
0xb14 = Hello {{name}}, you have {{count}} new messages
```

```js
RC.configure({ langPath: 'lang/', defaultLang: 'vi' })

RC.translate()                         // dịch các chỗ _() có sẵn trong HTML gốc của trang
RC.drop('inbox', 'main', { name, count }) // component tự dịch khi thả
RC._(0xb12, 'Lưu')                     // dịch trong JS (trả về chữ thường)
RC.lang()                              // 'vi': ngôn ngữ đang dùng
RC.lang('en')                          // lưu lựa chọn rồi tải lại trang bằng tiếng Anh
```

**Chọn chữ nào:** bản dịch của ngôn ngữ đang dùng, nếu thiếu thì của `defaultLang`, nếu vẫn thiếu thì hiện chữ ghi chú và báo `RC_NO_TRANSLATION` về `onError`. Ngôn ngữ đang dùng lấy theo thứ tự: `config.lang`, rồi `?lang=en` trên URL, rồi lựa chọn đã lưu bằng `RC.lang()`, cuối cùng là `defaultLang`. Chưa đặt `defaultLang` nghĩa là chưa dùng đa ngữ: các chỗ `_()` hiện đúng chữ ghi chú và không báo lỗi gì.

**Chỉ dịch giao diện, không dịch nội dung người dùng:**

- Dữ liệu đổ vào `{{khoá}}` không bao giờ bị dịch, kể cả khi người dùng gõ `_(0xb12,"...")`.
- `RC.translate()` bỏ qua: HTML chèn vào sau (chưa tin cậy), HTML do `RC.drop` tạo ra (đã dịch lúc thả), ô nhập liệu (`value` của `input`, nội dung `textarea`, `contenteditable`), `<code>`, `<pre>`, `<script>`, `<style>`, và phần tử có `translate="no"`.
- Nội dung người dùng mà server chèn sẵn vào HTML gốc thì hãy bọc bằng `translate="no"`. Đây là thuộc tính chuẩn của HTML, các công cụ dịch của trình duyệt cũng tôn trọng nó.

**An ninh:**

- Bản dịch luôn là chữ thường: được mã hoá HTML, không nhận `{{{ }}}`.
- Trong thuộc tính URL, bản dịch chỉ nhận URL an toàn.
- `RC.translate()` chỉ dịch các thuộc tính chữ (`title`, `alt`, `placeholder`, `aria-label`..., `value` của nút) và thuộc tính URL; không bao giờ dịch `on*` hay `style`.
- File `.lang` bị khoá trong `langPath`, mã ngôn ngữ lạ (`?lang=../x`) bị chặn (`RC_BAD_LANG`).

**Đổi ngôn ngữ** bằng cách tải lại trang, để mọi chỗ hiện cùng một ngôn ngữ. Với ứng dụng một trang, `RC.lang('en', false)` chỉ lưu lựa chọn: các lần `drop` / `swap` sau dùng ngôn ngữ mới, chỗ đã dịch giữ nguyên.

**Không để thấy chữ `_()` thoáng hiện:** component thả bằng `RC.drop` / `RC.swap` được dịch xong rồi mới đặt vào DOM, nên không bao giờ hiện `_()`. Còn HTML viết sẵn trong trang thì trình duyệt vẽ ra trước khi JS chạy, nên trong lúc chờ tải file `.lang` sẽ thấy `_(0xb12,"...")` trong tích tắc. Thư viện không can thiệp chỗ này; tự che bằng vài dòng CSS và JS thuần:

```html
<head>
	<style>
		.rc-cloak { visibility: hidden; }
	</style>
	<!-- JS bị tắt thì vẫn hiện nội dung -->
	<noscript><style>.rc-cloak { visibility: visible; }</style></noscript>
</head>

<section id="intro" class="rc-cloak">
	<h2>_(0xb20,"Giới thiệu")</h2>
</section>

<script>
	RC.translate('intro').finally(function () {
		document.getElementById('intro').classList.remove('rc-cloak') // dịch xong (hay lỗi) đều hiện lại
	})
</script>
```

- Dùng `visibility: hidden` thay vì `display: none` để trang giữ nguyên bố cục, không bị nhảy khi hiện ra.
- Chỉ che những vùng có `_()`, không che cả trang: nếu JS lỗi thì vùng che sẽ ẩn mãi.
- File `.lang` lỗi thì `RC.translate()` vẫn xong (hiện chữ ghi chú), nên `finally` luôn gỡ được lớp che.
- Muốn đỡ phải chờ thì tải trước file `.lang`: `<link rel="preload" href="lang/en.lang" as="fetch" crossorigin>`.
- Trang cần SEO thì nên đặt nội dung trong component, hoặc để server dịch sẵn.

**Kiểm tra bản dịch:** `tools/lang.js` quét `.html` / `.js`, so với từng file `.lang`, rồi liệt kê mã còn thiếu bản dịch, mã thừa, mã trùng, dòng sai và mã dùng với ghi chú khác nhau (dễ là đặt trùng mã):

```bash
node tools/lang.js --lang lang/ src/ index.html
node tools/lang.js --lang lang/ --strict      # thoát với mã 1 nếu còn thiếu, dùng cho CI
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

### Tin cậy: HTML lạ không gọi được Trick

Từ bản **3.0.0**, Paw chỉ nghe phần tử **đáng tin**, và thư viện tự nhớ phần tử nào đáng tin. Bạn không phải đánh dấu chỗ nào không đáng tin, nên không sợ quên:

| Nguồn | Đáng tin? |
|---|---|
| HTML gốc của trang (có sẵn khi trang dựng xong) | Có, tự động |
| HTML do `RC.drop` / `RC.swap` / `den.drop` tạo ra từ component | Có, tự động |
| HTML do code của bạn tự chèn (`innerHTML`, `createElement`, `cloneNode`, Shadow DOM của web component...) | Chỉ khi gọi `RC.trust(node)` |
| Mọi thứ khác: bình luận, nội dung AI sinh ra, widget, tiện ích trình duyệt... | **Không** |

Phần tử không đáng tin có `data-rc-trick` sẽ bị bỏ qua và báo 1 lần về `onError` (`RC_UNTRUSTED`). `data-*` của phần tử không đáng tin cũng không được gom vào `detail`. Bấm vào HTML lạ nằm bên trong một vùng đáng tin thì Trick của vùng đáng tin vẫn chạy như bình thường.

```js
// HTML do chính bạn viết rồi chèn bằng innerHTML: tin cậy nó
toolbar.innerHTML = '<button data-rc-trick="save">Lưu</button>'
RC.trust(toolbar)

// web component: tin cậy Shadow DOM của mình
this.attachShadow({ mode: 'open' }).innerHTML = '<button data-rc-trick="close">×</button>'
RC.trust(this.shadowRoot)
```

Chỉ gọi `RC.trust()` cho HTML do chính bạn viết, đừng gọi cho nội dung người dùng.

Còn một chỗ thư viện không tự phân biệt được: **HTML gốc của trang**. Nếu server chèn sẵn nội dung người dùng (bình luận...) vào trang, hãy bỏ các thuộc tính `data-rc-*` khỏi nội dung đó ngay ở server. Ví dụ với DOMPurify: `DOMPurify.sanitize(html, { ALLOW_DATA_ATTR: false })`. Ngoài ra, hãy nạp `raccoon-piece.js` bằng thẻ `<script>` thường (không `async`), để thư viện ghi nhận trang trước khi code khác kịp chèn nội dung lạ.

### Trick global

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
| `RC.trust(node)` | Tin cậy HTML do code của bạn tự chèn (node, fragment, shadow root hoặc id) |
| `RC.perform(name, detail?)` | Gọi thẳng 1 Trick bằng code, trả về `Promise` kết quả |
| `RC.tricks()` | Danh sách tên các Trick đang có |
| `RC.legacy()` | Chế độ tương thích 1.x: hàm global cũ và thuộc tính `comptTarget` / `comptAbout` |
| `RC.climb(node, attr)` | Leo cây DOM lấy giá trị thuộc tính (`attr` là tên hoặc mảng tên), `null` nếu không có |
| `RC.wake()` / `RC.sleep()` | Gắn / gỡ Paw và Mask khỏi `document` |
| `RC.paw(event)` / `RC.mask(event)` | Hàm xử lý sự kiện, dùng khi muốn tự gắn |

### Mask

Công cụ gỡ lỗi, mặc định tắt. Đặt 1 node có id `rc-mask` (và CSS `position: absolute`) vào trang rồi bật bằng `RC.configure({ mask: true })`. Khi rê chuột, bảng hiện `data-rc-about`, tên Trick, thẻ, vị trí, kích thước của node dưới con trỏ. Trick trên phần tử không đáng tin được ghi chú "chưa tin cậy".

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

Từ bản **3.0.0**, lỗi của thư viện có mã cố định `error.code`, để code xử lý theo mã thay vì đọc câu chữ:

| Mã | Khi nào |
|---|---|
| `RC_NAME_BLOCKED` | Tên component không hợp lệ (`../`, `?`, `#`...) |
| `RC_NOT_ALLOWED` | Component không có trong `allow` |
| `RC_OUT_OF_DOMAIN` / `RC_OUT_OF_PATH` | Component trỏ ra ngoài domain / thư mục được phép (kể cả do server chuyển hướng) |
| `RC_HTTP` | Server trả lỗi khi tải component, kèm `error.status` |
| `RC_TIMEOUT` | Tải component quá `timeout` |
| `RC_NO_TARGET` | Không tìm thấy node đích |
| `RC_BAD_MODE` | Vị trí chèn không hợp lệ |
| `RC_UNSAFE_URL` / `RC_UNSAFE_TEMPLATE` | `{{khoá}}` ở chỗ không an toàn (xem mục Den) |
| `RC_UNTRUSTED` | Bỏ qua Trick trên phần tử không đáng tin |
| `RC_NO_TRICK` | `RC.perform` gọi Trick chưa có |
| `RC_NO_TRANSLATION` | Mã nội dung chưa có bản dịch nào, đang hiện chữ ghi chú |
| `RC_BAD_LANG` | Mã ngôn ngữ không hợp lệ hoặc file `.lang` nằm ngoài `langPath` |

## Dùng với AI agent

Raccoon Piece nhỏ, nên một AI agent đọc vài trăm dòng là dùng được. Thư viện cũng đã chặn sẵn những đầu vào không đáng tin mà agent hay tạo ra:

- **Agent chọn component và dữ liệu:** tên component bị khoá trong thư mục và `allow`, `{{khoá}}` tự mã hoá HTML và chặn URL nguy hiểm.
- **Agent sinh ra HTML:** HTML đó không gọi được Trick, trừ khi bạn `RC.trust()` nó.
- **Bọc Trick thành tool cho agent:** `RC.tricks()` liệt kê các hành động, `RC.perform()` gọi chúng mà không cần sự kiện DOM. Lỗi trả về có `error.code` cố định.

```js
// mỗi Trick thành 1 tool mà agent gọi được
const tools = RC.tricks().map((name) => ({
  name,
  run: (args) => RC.perform(name, args) // Promise: kết quả, hoặc reject kèm error.code
}))

await RC.perform('feed', { raccoon: 'raccoon-1' })
```

Tài liệu API ngắn bằng tiếng Anh cho AI nằm ở [`llms.txt`](llms.txt) (cũng có trên trang: `https://trungctr.github.io/raccoon-piece/llms.txt`).

## Cấu hình

Mọi tuỳ chọn đều có giá trị mặc định hợp lý, chỉ đổi khi cần:

```js
RC.configure({ componentPath: 'views/', mask: true })
```

| Khoá | Mặc định | Mô tả |
|---|---|---|
| `componentPath` | `'components/'` | Thư mục chứa component, tương đối theo trang hiện tại. Component chỉ được tải từ bên trong thư mục này |
| `langPath` | `'lang/'` | Thư mục chứa file `.lang` |
| `defaultLang` | `null` | Ngôn ngữ mặc định, ví dụ `'vi'`. `null` = chưa dùng đa ngữ |
| `lang` | `null` | Ép 1 ngôn ngữ. `null` = theo `?lang=`, lựa chọn đã lưu, rồi `defaultLang` |
| `allow` | `null` | Danh sách component / thư mục con được phép, ví dụ `['user-card', 'admin/']`. `null` = mọi component trong `componentPath` |
| `cache` | `'memory'` | Nơi cất component: `'memory'` (bộ nhớ của trang), `'local'` (`localStorage`, dùng lại giữa các lần mở trang) hoặc `false` |
| `escape` | `true` | Mã hoá ký tự HTML trong `{{khoá}}`. `{{{khoá}}}` luôn chèn nguyên HTML |
| `onError` | in ra `console.error` | Hàm `(error, info)` nhận mọi lỗi. `info.type` là `'trick'`, `'instinct'`, `'den'`, `'wash'` hoặc `'lang'`; `error.code` là mã lỗi |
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
- **Bảo mật:** `{{khoá}}` luôn được mã hoá HTML. Chỉ dùng `{{{khoá}}}` (hoặc `escape: false`) với dữ liệu bạn tin tưởng. Chỉ phần tử đáng tin mới gọi được Trick (xem mục Tin cậy), nên HTML lạ chèn vào trang không gọi được Trick của bạn. Component chỉ được tải từ đúng domain và thư mục được phép; tên component lạ (`../`, `?`, `#`...) bị chặn. Nếu tên component lấy từ dữ liệu người dùng, hãy khai báo `allow`.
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

## Nâng cấp từ 2.x lên 3.0

Bản 3.0 thêm hai lớp an ninh không tắt được. Trang chỉ dùng HTML gốc và `RC.drop` / `RC.swap` không phải sửa gì. Chỉ cần đổi nếu bạn đang:

| Đang dùng | Cách sửa |
|---|---|
| Tự chèn HTML có `data-rc-trick` bằng `innerHTML`, `createElement`, `cloneNode`, `<template>`... | Gọi `RC.trust(node)` sau khi chèn, hoặc chuyển HTML đó thành component và dùng `RC.drop` |
| Web component có Trick trong Shadow DOM | Gọi `RC.trust(this.shadowRoot)` sau khi dựng |
| Nạp thư viện bằng `async` / sau khi trang đã chèn nội dung động | Nạp bằng `<script>` thường, hoặc `RC.trust()` phần HTML của bạn |
| `{{khoá}}` trong `onclick`..., trong giá trị không nháy, hoặc trong thẻ | Dùng Trick; viết `attr="{{khoá}}"` |
| `href="{{url}}"` với `javascript:`... | Dùng Trick thay cho link `javascript:` |

Nếu cần cách dùng thoải mái như trước, hãy tiếp tục dùng link nhúng của bản 2.2.0. Link theo phiên bản không bao giờ thay đổi.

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
llms.txt                  tài liệu API ngắn bằng tiếng Anh cho AI
index.html                trang demo
demo/                     Trick, giao diện và component của demo (den/ và chat/ là 2 hang)
tests/                    bộ test (test.html, test.js, run.js)
releases/                 các bản đã phát hành và versions.json
tools/release.js          công cụ đóng gói phiên bản mới
tools/lang.js             công cụ kiểm tra bản dịch (npm run lang)
```

Xem các thay đổi theo phiên bản trong [CHANGELOG.md](CHANGELOG.md).

## Giấy phép

[MIT](LICENSE) © 2022 TrungCTR ([trungctr.com](https://www.trungctr.com))
