# Travel Planner — bối cảnh dự án

Đây là project cá nhân giúp lên kế hoạch đi chơi: lưu địa điểm, tạo các "hoạt động" (item,
tên bảng/route vẫn là `items` — chỉ đổi tên hiển thị tiếng Việt) gắn với địa điểm + giá +
khung giờ, gom các hoạt động vào "chặng" (unit, tên bảng/route vẫn là `units`) — mỗi chặng
có khoảng thời gian riêng (start/end datetime) + "loại" động do user tự tạo (vd Ngày, Tuần),
và nhiều chặng gộp thành 1 "kế hoạch" (plan) tổng.

## Tech stack đã chọn (ưu tiên free, dùng cá nhân)

- Frontend: React + Vite + **TypeScript**, TailwindCSS, lucide-react (icon)
- **TypeScript strict, không dùng `any`** — `tsconfig.json` bật `strict` + `noImplicitAny` +
  `noUnusedLocals/Parameters`; `npm run typecheck` (hoặc `npm run build`, đã chạy `tsc
  --noEmit` trước khi bundle) phải sạch. Kiểu miền tập trung ở `src/shared/types/models.ts`,
  schema cho supabase-js ở `src/lib/database.types.ts` (viết tay, để mọi truy vấn
  `supabase.from(...)` được suy kiểu thay vì trả `any`), hình dạng `{ data, error }` chung
  của service ở `src/services/types.ts`. Cần "mở khoá" 1 interface cho supabase thì dùng
  `Cols<T>` trong `database.types.ts` (interface không có index signature ngầm).
- UI components: Ant Design (`antd`) — Button/Modal/Input/DatePicker dùng qua wrapper ở
  `src/shared/components/`, theme khớp design system ở `src/shared/theme/antdTheme.ts`
- Design system (xem mục "Design system" bên dưới): brand **indigo → violet → fuchsia**
  (khớp 2 màu của logo), khai báo thành thang `brand-*` trong `tailwind.config.js`
  (`brand-500` = `#6366F1`) + biến CSS `--color-*` trong `src/index.css`;
  font Inter (body) + Plus Jakarta Sans (`font-display`, cho tiêu đề) + JetBrains Mono
  (`font-mono`, cho số/giờ/toạ độ), load qua Google Fonts ở `index.html`
- **PWA**: cài được lên màn hình chính, chạy offline ở mức app shell — xem mục "PWA" bên dưới
- Bản đồ: react-leaflet + leaflet — tile **CARTO Voyager** (mặc định, sáng & sạch hơn OSM
  thô) và **Esri World Imagery** (lớp "Vệ tinh"), cả 2 đều free không cần API key; đổi lớp
  bằng nút nổi trên bản đồ. Pin là `divIcon` tự vẽ (`.tp-pin` trong `src/index.css`)
- Drag & drop trên trục thời gian (tab Lịch trình của kế hoạch) **không dùng dnd-kit** mà
  dùng pointer event thô: xem `src/components/plan/timeline/`
- Routing: react-router-dom
- Backend/Database: Supabase (Postgres + Auth + Storage) — không viết server riêng,
  gọi qua tầng service (`src/services/*.service.ts`), client dùng chung ở
  `src/lib/supabaseClient.ts`
- Auth: Supabase Auth, đăng nhập bằng Google OAuth — session quản lý qua
  `src/context/AuthContext.tsx` (`useAuth()`), route được bảo vệ bởi
  `src/routes/ProtectedRoute.tsx`
- Tính khoảng cách/thời gian di chuyển: OpenRouteService API (free key, không cần thẻ tín dụng)
- Drag & drop: `@dnd-kit/core` + `@dnd-kit/sortable` — sensor dùng chung ở
  `src/shared/hooks/useDragSensors.ts`. ⚠️ **Không dùng `PointerSensor`**: pointer event
  gộp cả chuột lẫn chạm nên trên điện thoại vuốt để cuộn bị hiểu thành kéo (hoặc trình
  duyệt giành gesture rồi bắn `pointercancel` làm hỏng cú kéo). Thay bằng `MouseSensor`
  (kéo sau 5px) + `TouchSensor` (**giữ 220ms** mới vào chế độ kéo, nên vuốt nhanh vẫn cuộn
  bình thường). 3 chỗ dùng:
  1. lưới trang Hoạt động (`ItemsPage`, `rectSortingStrategy`),
  2. cột "đã chọn" của `DualListPicker` (`verticalListSortingStrategy`),
  3. **Plan Builder** (`src/components/plan/PlanBoard.tsx`) — board nhiều lane, **2 chế độ
     kéo** loại trừ nhau chọn bằng `Segmented`: "Sắp chặng" (kéo lane đổi thứ tự, ngang,
     `closestCenter`) và "Sắp hoạt động" (kéo hoạt động giữa/trong lane, `closestCorners`).
     Ở chế độ nào thì **chỉ loại tương ứng được đăng ký** với dnd-kit (`disabled` của
     `useSortable`/`useDroppable`), tránh dnd-kit chọn nhầm đích khi trộn 2 trục.
     Lane khi là phần tử sortable dùng id có tiền tố `LANE_SORT_PREFIX` (`"lane:"`) để
     **khác** id lúc nó là vùng thả hoạt động — cùng id thì không phân biệt được đang thả
     chặng hay thả hoạt động.
     ⚠️ 2 thứ bắt buộc, bỏ là "kéo bị lệch": (a) `DragOverlay` phải `createPortal` ra
     `document.body` — nó dùng `position: fixed`, mà wrapper board có `animate-fade-up`
     (`fill-mode: both`) nên giữ lại `transform: translateY(0)`, và **mọi** transform khác
     `none` đều tạo containing block mới cho con `fixed`; (b)
     `measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}` — board cuộn ngang
     ở ngoài + cuộn dọc trong từng lane, đo rect 1 lần lúc bắt đầu kéo là cũ ngay khi cuộn.
- Deploy frontend: Vercel hoặc Netlify (free tier)
- Giải mã link Google Maps (dán vào modal địa điểm để tự điền tên + lat/lng): Supabase Edge
  Function `supabase/functions/resolve-maps-link` (theo redirect của link rút gọn
  `maps.app.goo.gl/...` phía server để né CORS), gọi qua
  `src/services/mapsLink.service.ts`; parse URL đầy đủ ra tên/toạ độ bằng
  `src/shared/utils/googleMapsLink.ts` (thuần regex, không cần gọi mạng)

## Design system

Hướng thiết kế: **vibrant SaaS** — nền sáng ngả tím (`#F7F8FF`), card trắng bo 16-24px,
gradient brand **indigo → violet → fuchsia** cho mọi điểm nhấn, cộng **hero tối** (
`.gradient-hero`, phủ `.hero-grid`) cho landing page, cột trái trang đăng nhập và phần
Tổng quan kế hoạch. Có đủ 2 theme sáng/tối, chọn qua `ThemeSwitcher` (`system` mặc định).

- `src/index.css` là **nguồn sự thật duy nhất của màu**: mọi màu khai báo thành biến CSS
  `--color-*` (dạng `R G B` để Tailwind ghép được alpha), theme tối ghi đè trong
  `[data-theme="dark"]`. `src/theme/themeTokens.ts` là **bản sao bằng hex** của bộ biến
  đó cho antd (antd không đọc được biến CSS) — **sửa 1 bên phải sửa bên kia**.
- `tailwind.config.js` — map biến CSS thành tên semantic (`bg-surface`, `text-text-muted`,
  `border-border`, `bg-primary`, `bg-accent`...), thang `brand-*` tĩnh, shadow
  `xs`/`card`/`card-hover`/`pop`/`glow`, animation, breakpoint phụ `xs` (360px).
- ⚠️ **Thang `opacity` đã mở full 0..100** trong `tailwind.config.js`. Mặc định Tailwind
  chỉ có 0/5/10/20/25/…/100, nên những class kiểu `bg-primary/8`, `border-border/12`,
  `bg-surface-elevated/84` **không sinh ra CSS nào cả** — phần tử mất trắng nền/viền chứ
  không phải mờ đi. Trước đây có 122 class như vậy nằm rải rác. **Đừng bỏ phần
  `opacity` này đi.**
- Class dùng lại trong `src/index.css`: `.surface` / `.surface-muted` / `.surface-soft` /
  `.surface-highlight` (các mức card), `.glass` (thanh nổi có backdrop-blur: header, nav
  dưới), `.gradient-brand` / `.gradient-brand-soft` / `.gradient-hero`, `.text-gradient`,
  `.ring-gradient` (viền 1px gradient), `.shine` (vệt sáng quét khi hover), `.aurora`
  (nền 2 vệt sáng mờ), `.glow-brand`, `.pressable` (lún nhẹ khi nhấn — phản hồi cho
  mobile), `.hover-reveal`, `.scroll-thin`, `.no-scrollbar`, `.hero-grid`, `.tnum`,
  `.safe-top` / `.safe-bottom`.
- ⚠️ **`.hover-reveal` thay cho `opacity-0 group-hover:opacity-100`**: viết kiểu Tailwind
  thuần thì trên điện thoại (không có hover) nút sửa/xoá trên thẻ **vĩnh viễn vô hình**,
  không thao tác được. `.hover-reveal` mặc định HIỆN, chỉ ẩn trong
  `@media (hover: hover) and (pointer: fine)`.
- Quy ước: **không** viết lại chuỗi `rounded-... border-... shadow-...` dài ở từng file —
  dùng `.surface` hoặc primitive dưới đây.

## Kiến trúc code

- `src/shared/constants/tables.ts` — enum tên bảng (`TABLES`), mọi service dùng chung,
  tránh chuỗi `"locations"` rải rác.
- `src/shared/constants/routes.ts` — enum đường dẫn route (`ROUTES`) + helper
  `planPath(id)`, router + `Header` + `PlanCard` dùng chung.
- `src/shared/constants/board.ts` — `LIBRARY_LANE`, id giả của lane "kho hoạt động" trong
  Plan Builder (để phân biệt với lane là chặng thật).
- `src/shared/components/` — component UI dùng chung. Wrapper antd: `Button`, `Modal`,
  `Input`/`TextArea`, `DatePicker`, `ImageUrlInput`. Primitive của design system:
  `Badge` (mọi chip metadata, có `tone` neutral/brand/amber/emerald/violet/rose/inverse),
  `StatTile` (ô số liệu, `inverse` khi đặt trên hero tối), `PageHeader` (icon gradient +
  tiêu đề + actions + hàng filter), `EmptyState`, `Field` (label + control cho form
  modal), `IconButton` (nút icon nhỏ trên card, `forwardRef` nên dùng được làm trigger
  của `Popconfirm`/`Dropdown`), `MediaPreview`/`MediaViewer` (xem ảnh/video, mục
  "Xem media" bên dưới), `MultiSelectFilter` (bộ lọc chọn-nhiều có search + phân trang,
  mục "Bộ lọc chọn nhiều" bên dưới). Luôn ưu tiên dùng lại thay vì viết
  `<button>`/`<span>` thô hoặc import thẳng từ `antd`.
- `src/shared/hooks/` — hook dùng chung: `useDragSensors` (sensor dnd-kit, xem mục
  "Drag & drop"), `useMediaQuery`/`useIsCompact` (chỉ dùng khi kích thước phải vào **tính
  toán** — vd bề rộng cột nhãn gantt tham gia công thức pixel↔thời gian; còn lại cứ dùng
  breakpoint của Tailwind trong `className`).
- `src/shared/utils/escapeLike.ts` — `escapeLike()`, escape `%`/`_` trước khi đưa vào
  `.ilike(...)`. **Mọi** service tìm-theo-tên phải đi qua nó (locations/items/units/plans),
  không thì gõ "50%" sẽ thành ký tự đại diện.
- `src/shared/utils/format.ts` — **nơi duy nhất** định dạng hiển thị: `formatPrice`,
  `formatPriceShort`, `formatDate`, `formatTime`, `formatDateRange`, `formatDateTimeRange`,
  `formatDuration`, `formatDistance`, `dayCount`. Trước đây mỗi card tự viết lại
  `formatRange` nên format lệch nhau giữa các trang — đừng lặp lại chuyện đó. File này
  **chỉ định dạng**, không tính giờ.
- `src/shared/utils/schedule.ts` — **nơi duy nhất** tính "chạy từ lúc nào tới lúc nào":
  `itemRange`/`itemDurationMinutes`, `unitRange`/`unitDurationMinutes`,
  `computeItemSchedule(unit, items, breakMinutes)`, `snapToMinutes`/`clampTime`,
  `DEFAULT_UNIT_DURATION_MINUTES = 360`. **Quy tắc bất di bất dịch: có mốc kết thúc thì
  mốc kết thúc thắng**, chỉ khi thiếu mới lấy `bắt đầu + duration_minutes`. Mọi chỗ hiển
  thị khoảng thời gian của hoạt động/chặng đều phải đi qua đây, đừng tự `dayjs().add()`.
- `src/shared/utils/planStats.ts` — tính động cost/thời lượng: `groupItemsByUnit(items)`
  → `Map<unitId, item[]>` đã sắp thứ tự, `unitStats(items, breakMinutes)` →
  `{itemCount, cost, minutes}` (thời lượng **nội dung**, khác với khoảng thời gian đã xếp
  lịch của chặng — cái đó là `unitRange()`), `unitsForPlan(units, planId)`,
  `planTotals(planUnits, itemsByUnit)`.
- `src/shared/utils/geo.ts` — `distanceMeters` (Haversine) + `boundingBox`, dùng cho nút
  "Tìm địa điểm ở đây" trên bản đồ (lọc thô bằng bbox ở Postgres rồi lọc chính xác ở client,
  không cần bật PostGIS).
- `src/shared/theme/antdTheme.ts` — theme token antd (brand cyan, neutral slate, bo góc,
  shadow), áp dụng qua `<ConfigProvider>` bọc toàn app ở `main.tsx`.
- `src/services/*.service.ts` — 1 file/bảng, là nơi duy nhất gọi `supabase.from(...)` cho
  bảng đó (kể cả khi thao tác xuất phát từ trang khác — vd `units.service.ts` gọi hàm
  `assignItemsToUnit`/`unassignItemsFromUnit` export từ `items.service.ts` thay vì tự
  `supabase.from(TABLES.ITEMS)`). `locations`/`items`/`units`/`unitTypes`/`plans` đã CRUD
  thật; `unitRoutes` service vẫn là stub, chờ roadmap.
  **Quy ước quan hệ**: `updateUnit`/`updatePlan` coi `itemIds`/`unitIds` **`undefined` =
  không đụng tới quan hệ** (chỉ sửa metadata) — dùng khi form mở từ Plan Builder, nơi việc
  gán đã làm bằng kéo-thả.
  **Quy ước phân trang**: hàm `list*Page(...)` trả `QueryResult<PageResult<T>>`
  (`{rows, total, hasMore}` — kiểu chung ở `src/services/types.ts`) và luôn nhận
  `{search, offset, limit}`. Hiện có `listLocationsPage`, `listItemsPage`,
  `listUnitsPage`, `listPlansPage`. ⚠️ `listItemsPage` **bắt buộc** sắp thêm
  `created_at`/`id` sau `order_index`: `items.order_index` chỉ duy nhất trong 1 chặng,
  không phá thế hoà thì `range()` trả trùng/bỏ sót dòng giữa 2 lần "tải thêm".
  Kèm theo là bộ hàm tra cứu lẻ `listUnitsByIds`/`listPlansByIds` (lấy nhãn cho đúng
  những dòng đang hiển thị, thay vì kéo cả bảng về) và `listUnitIdsForPlans` — lọc hoạt
  động **theo kế hoạch** buộc phải quy về danh sách chặng trước vì `items` chỉ có
  `unit_id` và supabase-js không viết được subquery.
- `src/context/AuthContext.tsx` — `AuthProvider` + `useAuth()`, theo dõi session qua
  `supabase.auth.onAuthStateChange`.
- `src/layouts/AppLayout.tsx` + `src/components/Header.tsx` + `src/components/AppSidebar.tsx`
  + `src/components/BottomNav.tsx` — layout chung cho mọi trang đã đăng nhập.
  **Điều hướng chia theo khổ màn hình, phải có ĐỦ CẢ HAI**: `AppSidebar` chỉ hiện từ `xl`
  trở lên (`hidden xl:flex`), còn dưới `xl` là `BottomNav` cố định ở đáy. Bỏ 1 trong 2 thì
  có khổ máy không còn cách nào chuyển trang (đúng lỗi đã từng có: mobile không có nav).
  `main` phải chừa `pb-24` dưới `xl` cho `BottomNav` khỏi che nội dung. Danh sách điểm đến
  dùng chung ở `src/shared/constants/nav.ts` (`NAV_ITEMS`).
  Header: sticky nền mờ (`.glass`), có logo+tên app ở khổ nhỏ (vì sidebar bị ẩn), nút
  thu/mở sidebar ở desktop, `ThemeSwitcher` + `LanguageSwitcher` + avatar mở `Dropdown`.
- `src/pages/*` — 1 file/trang, map với route trong `App.tsx`. Container chuẩn của trang:
  `mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6`.
- `src/components/plan/` — các mảnh của trang chi tiết kế hoạch (`PlanOverview`,
  `PlanBoard`, `BoardLane`, `BoardItemCard`, `PlanTimeline`); đây là feature nhiều mảnh nên
  được gom thư mục con, phần còn lại của `src/components/` vẫn phẳng.
- `src/components/plan/timeline/` — phần "gantt" của tab Lịch trình, tách nhỏ để phần
  toán pixel↔thời gian suy luận được một chỗ: `scale.ts` (`createScale`/`fitZoom`,
  `xOf`/`timeAt`/`widthOf`; zoom là **dải liên tục** `ZOOM_MIN=2 … ZOOM_MAX=100` bước
  `ZOOM_STEP=2` px/giờ cho slider, không còn vài nấc cố định — dùng `clampZoom()` để kẹp),
  `useTimelineDrag.ts` (engine kéo/kéo-mép/kéo-từ-cột-chờ bằng pointer event thô + snap 15
  phút, trả `draft` để vẽ preview), `useRowReorder.ts` (kéo tay cầm ở cột nhãn để sắp lại
  `order_index`; **không** dùng dnd-kit vì mỗi hàng nằm ở 2 nhánh DOM — nhãn cột trái +
  thanh ở canvas — nên chỉ tính ra 1 mảng id rồi cho cả 2 cột cùng render theo nó),
  `TimelineBar.tsx` (thanh có 2 mép resize — ⚠️ phải giữ class `touch-none` trên thanh,
  không thì trên điện thoại trình duyệt giành gesture để cuộn và bắn `pointercancel`, kéo
  không bao giờ ăn), `colors.ts` (bảng màu chặng + `priceShadeIndex()` quy giá ra 1 trong
  4 sắc thái đậm dần). Cột nhãn rộng `LABEL_WIDTH` 216px, thu còn `LABEL_WIDTH_COMPACT`
  132px dưới `lg` (216px trên màn 390px thì phần gantt gần như không còn chỗ) — giá trị
  này đi vào cả `fitZoom()` nên dùng biến `labelWidth`, đừng hardcode lại.
- `src/components/DualListPicker.tsx` — UI 2 cột "chọn + sắp thứ tự" dùng chung cho
  `ItemFormModal` (chọn địa điểm) và `UnitFormModal` (chọn hoạt động): trái là danh sách
  nguồn có search + `Pagination` (5 dòng/trang), phải là danh sách đã chọn kéo-thả sắp xếp
  lại được. Cần picker kiểu này ở chỗ mới thì dùng lại nó, đừng copy.
- `src/components/LocationsMap.tsx` — bản đồ react-leaflet dùng chung: đổi lớp nền
  (Voyager/Vệ tinh), nút **"Tìm địa điểm ở đây (700m)"** (lấy tâm khung nhìn hiện tại),
  vòng tròn bán kính đang lọc, pin `divIcon` + tooltip, bấm pin gọi `onSelectLocation` (trang
  Địa điểm mở đúng modal chi tiết như khi bấm thẻ trong danh sách). Nút nổi nằm *bên trong*
  `MapContainer` nên bắt buộc `L.DomEvent.disableClickPropagation`, không thì bấm nút sẽ kéo
  cả bản đồ. Fix icon marker mặc định của Leaflet ở `src/shared/map/leafletIconFix.ts`
  (bắt buộc khi bundle bằng Vite).
- `src/shared/utils/googleMapsLink.ts` — parse URL Google Maps đầy đủ ra tên + lat/lng bằng
  regex (không gọi mạng); `src/services/mapsLink.service.ts` gọi Edge Function
  `resolve-maps-link` để theo redirect của link rút gọn `maps.app.goo.gl/...` trước, rồi mới
  parse — dùng ở `LocationFormModal` (ô "Dán link Google Maps").

## Xem media (`src/shared/components/MediaPreview.tsx`)

Mọi ảnh/video bấm-để-xem-to đều đi qua file này, **đừng viết `<img>` trần rồi tự làm
lightbox**:

- `MediaPreview` — bọc 1 thumbnail: nhận `sources` (mảng url hoặc `MediaItem`) + `index`,
  render `children` (markup ảnh/video đã style sẵn) hoặc tự dựng thumbnail, kèm huy hiệu
  kính lúp góc phải (`.hover-reveal`). Luôn `stopPropagation` vì thumbnail hay nằm trong
  thẻ/hàng đã có `onClick` riêng — không chặn thì bấm xem ảnh sẽ mở luôn modal của thẻ cha.
- `MediaViewer` — lightbox phủ kín màn hình, `createPortal` ra `document.body`.
  Zoom `0.25…6` bằng nút +/−, bấm số % để về 100%, double-click bật/tắt 2×, kéo để pan
  khi đang phóng to, mũi tên/thumbnail để chuyển ảnh. **Cố ý không dùng antd `Modal`**:
  viewer cần phủ toàn màn hình và hay mở *đè lên* modal chi tiết đang có.
  ⚠️ Listener bàn phím bắt ở **pha capture + `stopPropagation`** — để bubble bình thường
  thì 1 phím Esc đóng luôn cả antd Modal bên dưới.
- Loại media suy từ đuôi file (`mediaType`), truyền `type` khi url không có đuôi.

## Bộ lọc chọn nhiều (`src/shared/components/MultiSelectFilter.tsx`)

Chip mở `Popover` chứa ô search (debounce 300ms) + danh sách tick chọn + nút "Tải thêm".
Danh sách nguồn **không tải hết một lần** — mỗi lần 1 trang qua prop
`loadOptions({search, offset})`, và chỉ nạp khi popover đang mở.

- Nhãn của mục đang chọn được cache trong 1 `Map` (ref) vì mục đó có thể không nằm trong
  trang hiện tại — không cache thì chip hiển thị ra id thô.
- Mỗi lần đổi từ khoá/nguồn là 1 "phiên" (`requestRef`), phản hồi của phiên cũ bị bỏ qua.
- `reloadKey` = nguồn dữ liệu đã khác nên nạp lại từ trang đầu (trang Hoạt động truyền
  `planIds.join(",")` vào bộ lọc chặng, vì chọn kế hoạch xong thì danh sách chặng đổi).

## Chuỗi modal "xem sâu"

Từ Tổng quan kế hoạch / modal chi tiết chặng đều đi được xuống tận đáy:
**chặng → hoạt động → địa điểm → ảnh**. Cách nối: mỗi modal nhận callback `onOpen*`
(`UnitDetailModal.onOpenItem`, `ItemDetailModal.onOpenLocation`,
`UnitTimelineCard.onOpenItem`, `VisitedLocations.onOpenLocation`) — **không truyền = phần
đó không bấm được**, dùng cho màn chỉ-xem. State của các modal do trang (hoặc
`PlanOverview`) giữ, antd tự lo z-index khi chồng modal.

- `ItemDetailModal.onEdit` là **optional**: mở từ màn chỉ-xem (`/p/:token`) thì bỏ đi để
  ẩn nút Sửa.
- `LocationDetailModal` nhận **cả** `LocationRow` đầy đủ lẫn `ItemLocation` rút gọn từ
  join (`LocationDetailTarget`) — mở từ hoạt động thì chỉ có bản rút gọn, gọi thêm 1 vòng
  mạng chỉ để xem nhanh là không đáng. Nút "Sửa" chỉ hiện với bản đầy đủ
  (`asLocationRow()` kiểm tra bằng `"created_at" in location`).
- Vì thế `ItemLocation` có thêm `description` (optional) và `SELECT` của
  `items.service.ts`/`planExpenses.service.ts` + RPC `get_shared_plan` đều lấy cột này.
- Bấm dòng "thời gian di chuyển" giữa 2 hoạt động ở Tổng quan mở `RouteMapModal` với
  `kind: "leg"` (địa điểm cuối của hoạt động này → địa điểm đầu của hoạt động sau) và
  `autoFindRoute` (chỉ 2 điểm thì chẳng có gì để chọn). ⚠️ `RouteMapModal` giữ state chọn
  điểm bên trong nó mà `destroyOnHidden` chỉ huỷ thân modal chứ không unmount component —
  nên `PlanOverview` truyền `key={mapModalKey}` để remount sạch mỗi khi đổi mục tiêu.

## PWA (cài được lên điện thoại, chạy offline mức app shell)

Làm tay, **không dùng `vite-plugin-pwa`** (khỏi thêm dependency + đổi build config):

- `public/manifest.webmanifest` — `display: standalone`, `start_url: /plans`, theme màu
  brand, 4 icon (192/512 thường + 192/512 maskable) + shortcut Kế hoạch/Địa điểm.
- `public/icons/*` — sinh từ `public/logo.svg` đặt trên nền gradient brand.
- `public/sw.js` — service worker viết tay. Chiến lược: **network-first cho điều hướng**
  (deploy mới tới được máy người dùng ngay, hỏng mạng thì trả app shell trong cache),
  **cache-first cho `/assets/*`** (Vite băm hash nên nội dung bất biến),
  stale-while-revalidate cho ảnh/icon. **Tuyệt đối không đụng vào request khác origin**
  (Supabase, tile bản đồ) và request không phải GET — cache nhầm data Supabase còn tệ hơn
  là không có offline.
- `src/pwa/serviceWorker.ts` — đăng ký SW. ⚠️ Gọi **1 lần trong `main.tsx`**, KHÔNG đặt
  trong component: từng để trong `PwaBanners` (chỉ mount ở trang chủ + layout đã đăng
  nhập) nên vào thẳng `/login` là SW không bao giờ được đăng ký.
- `src/pwa/usePwa.ts` — `useInstallPrompt` (bắt `beforeinstallprompt`, nhớ lựa chọn "để
  sau" trong localStorage), `useServiceWorker` (báo có bản mới), `useOnlineStatus`.
- `src/components/PwaBanners.tsx` — 3 banner ở đáy: mất mạng / có bản mới / mời cài
  (iOS không có API cài nên chỉ hướng dẫn "Thêm vào MH chính"). Prop `aboveBottomNav` để
  không nằm đè lên `BottomNav` khi ở trong app.
- `index.html` — `viewport-fit=cover` + các thẻ `apple-mobile-web-app-*`; CSS dùng
  `env(safe-area-inset-*)` (`.safe-top`/`.safe-bottom`, padding của `Header`/`BottomNav`).
- Mobile: `index.css` ép `font-size: 16px` cho input dưới 640px (iOS Safari tự phóng to
  trang khi focus vào input nhỏ hơn 16px), và có CSS cho antd Modal full-width ở khổ nhỏ.

Kiểm tra nhanh sau khi build: `vite preview` rồi mở DevTools → Application → Service
Workers (phải thấy `sw.js` activated + 2 cache `tp-shell-v1`, `tp-assets-v1`). Đổi logic
trong `sw.js` thì **tăng `VERSION`**, không thì cache cũ không bị dọn.

## Data model (Postgres, xem `supabase/schema.sql`)

- `users`: user_id (PK, = `auth.users.id`), email, full_name, avatar — **tự động tạo bằng
  Postgres trigger** khi có user mới đăng nhập lần đầu (không phải app tự upsert).
- `locations`: id, user_id (FK), name, description, lat, lng, images (text[])
- `items` (hoạt động, tên bảng/code vẫn là `items`): id, user_id (FK), unit_id (FK,
  **nullable** — hoạt động có thể tồn tại độc lập chưa gắn unit nào), name, price,
  **start_time, end_time (timestamptz — mốc thời gian đầy đủ, không phải cột `time`)**,
  duration_minutes, note, order_index. Ưu tiên: có `end_time` thì lấy `end_time`, không thì
  `start_time + duration_minutes` (xem `schedule.ts`). **1 hoạt động có thể gắn nhiều địa
  điểm** qua bảng nối `item_locations` (không phải cột `location_id` 1-1 nữa)
- `item_locations`: id, user_id (FK), item_id (FK), location_id (FK), order_index — giữ
  thứ tự địa điểm trong 1 hoạt động; `src/services/items.service.ts` tự join + sắp xếp lại
  ở client thành mảng `item.locations` (không expose cấu trúc bảng nối ra UI)
- `units` (hiển thị là "Chặng", tên bảng/route/service vẫn giữ `units`): id, user_id (FK),
  plan_id (FK, nullable), unit_type_id (FK tới `unit_types`, nullable), name, description,
  start_date, end_date (timestamptz — chọn cả ngày lẫn giờ), **duration_minutes (not null,
  default 360 = 6h — chặng nào cũng có khoảng thời gian)**, break_minutes, order_index.
  Ưu tiên giống hoạt động: có `end_date` thì `end_date` thắng, không thì `start_date +
  duration_minutes`. `start_date = null` = chưa xếp lịch. 1 chặng gom nhiều
  hoạt động qua `items.unit_id` (1-nhiều, không phải bảng nối) — `order_index` của `items`
  khi đó biểu diễn thứ tự hoạt động **trong chặng đó**; hoạt động chưa gắn chặng nào thì
  `order_index` biểu diễn thứ tự trong danh sách Hoạt động chung
- `unit_types` ("loại" của chặng, vd Ngày/Tuần...): id, user_id (FK), name — **danh sách
  động do user tự tạo dần** qua `src/services/unitTypes.service.ts`, không có sẵn cố định;
  tạo/xoá ngay trong `UnitFormModal` (chip chọn loại, có ô thêm loại mới + nút xoá từng loại)
- `plans` (kế hoạch tổng): id, user_id (FK), name, description, start_date, end_date,
  **share_token (text, unique, nullable)** — có giá trị (uuid ngẫu nhiên) thì link xem
  trước công khai `/p/:token` mở được, null = tắt chia sẻ
- `unit_routes` (cache khoảng cách): unit_id, user_id (FK), distance_km, duration_min,
  route_geometry — tính bằng OpenRouteService Matrix API, chỉ recompute khi thứ tự/địa
  điểm trong unit đổi
- `plan_collaborators` (chia sẻ kế hoạch cho user khác cùng sửa): id, plan_id (FK),
  user_id (FK tới người **được mời** — khác mọi bảng khác, cột này **không** có
  `default auth.uid()`), invited_email (denormalize để hiển thị, không join sang
  `users` vì RLS bảng đó chỉ cho tự đọc dòng của mình). Người được mời có toàn quyền
  sửa chặng/hoạt động/địa điểm/loại của kế hoạch đó như chủ sở hữu (RLS mở rộng qua
  các hàm SQL `is_plan_collaborator`/`unit_is_shared_with_me`/`item_is_shared_with_me`/
  `owner_shared_with_me` trong `schema.sql`, tất cả `security invoker` để tự lọc theo
  đúng `auth.uid()` người gọi — không dùng `security definer` ở nhóm hàm này). Mời
  bằng email qua RPC `find_user_id_by_email` (`security definer`, vì `users` RLS
  không cho tự tra người khác). Chỉ chủ sở hữu xoá được kế hoạch/mời-gỡ collaborator;
  collaborator sửa được mọi thứ khác nhưng không thấy nút xoá kế hoạch (ẩn ở UI, RLS
  cũng chặn ở tầng DB). Link xem trước công khai (`share_token`) đọc qua RPC riêng
  `get_shared_plan` (`security definer`, an toàn vì phải biết đúng token — không liệt
  kê được), không qua RLS thường vì người xem không đăng nhập.

Mọi bảng dữ liệu (trừ `users`) có cột `user_id uuid not null default auth.uid()` và **bật
Row Level Security (RLS)** — mỗi user chỉ đọc/ghi được dữ liệu của chính mình, chặn thật ở
tầng DB chứ không chỉ lọc ở UI.

Tổng cost/quãng đường của Plan = tổng hợp từ Unit, Unit tổng hợp từ Item — **tính động
(computed), không lưu cứng** ngoại trừ cache route ở trên.

## ⚠️ Bước thủ công bắt buộc — bật Google OAuth provider

Đăng nhập Google **sẽ không hoạt động** cho tới khi làm thủ công trong Supabase Dashboard
(không thể làm bằng code):

1. Google Cloud Console → tạo OAuth 2.0 Client ID (Web application) → Authorized redirect
   URI = `https://<project-ref>.supabase.co/auth/v1/callback`; Authorized JavaScript origins
   thêm domain thật sẽ dùng để đăng nhập (vd `http://localhost:5173`, domain Vercel)
2. Supabase Dashboard → Authentication → Providers → Google: bật, dán Client ID/Secret
3. Supabase Dashboard → Authentication → URL Configuration: set Site URL + Additional
   Redirect URLs (vd `http://localhost:5173` cho dev)

**Mỗi khi deploy lên domain mới (vd Vercel)**: phải quay lại bước 3 để thêm domain đó vào
Site URL / Additional Redirect URLs (dùng `https://*.vercel.app` nếu có preview deployment),
nếu không đăng nhập Google sẽ lỗi `bad_oauth_state` — do Supabase fallback redirect về Site
URL cũ (thường là `http://localhost:3000` mặc định lúc tạo project) thay vì domain thật vừa
deploy, khiến state/PKCE verifier không khớp domain.

## ⚠️ Bước thủ công bắt buộc — deploy Edge Function `resolve-maps-link`

Ô "Dán link Google Maps" trong modal địa điểm chỉ giải mã được **link rút gọn**
(`maps.app.goo.gl/...`) sau khi Edge Function này được deploy lên Supabase (chưa deploy thì
link đầy đủ vẫn parse được bình thường vì phần đó chạy client-side thuần regex, không cần
Edge Function):

1. Cài Supabase CLI (`npm i -g supabase` hoặc `brew install supabase/tap/supabase`)
2. `supabase login` rồi `supabase link --project-ref <project-ref>`
3. `supabase functions deploy resolve-maps-link`

## Roadmap tính năng

1. ✅ **Location Manager** (`src/pages/LocationsPage.tsx`) — CRUD địa điểm qua modal
   (xem/sửa/tạo), nối Supabase thật qua `src/services/locations.service.ts`. Bố cục 2 cột:
   danh sách bên trái + **bản đồ luôn hiện** bên phải (sticky, cao gần hết màn hình).
   - **Tìm theo tên**: ô search debounce 300ms, lọc ở tầng Postgres (`ilike`, đã escape
     `%`/`_`), **không** lọc ở client.
   - **Phân trang + infinite scroll**: `listLocationsPage({search, offset, limit})` trả
     `{rows, total, hasMore}` (`LOCATIONS_PAGE_SIZE = 12`, sắp theo `created_at` giảm dần);
     trang dùng `IntersectionObserver` trên 1 ô "mồi" cuối danh sách để tải tiếp. Mỗi lần
     đổi từ khoá là 1 "phiên" mới (`requestRef`), phản hồi của phiên cũ bị bỏ qua.
   - **Tìm quanh đây**: nút trên bản đồ lấy tâm khung nhìn → `listLocationsNear(center,
     700m)` (bbox ở Postgres + Haversine ở client, xem `geo.ts`), danh sách chuyển sang
     chế độ vùng (kèm badge khoảng cách + vòng tròn trên bản đồ, có nút "Bỏ lọc vùng").
   - Bấm pin trên bản đồ mở **đúng modal chi tiết** như khi bấm thẻ; nút 🎯 trên thẻ bay
     tới địa điểm đó (`focusId`).
   - Modal tạo/sửa có ô dán link Google Maps (đầy đủ hoặc rút gọn `maps.app.goo.gl`) để tự
     điền tên + lat/lng, xem `googleMapsLink.ts` + Edge Function `resolve-maps-link` ở trên.
2. ✅ **Đăng nhập Google + layout + services layer** — `src/pages/LoginPage.tsx` (2 cột:
   pitch trên nền tối + nút Google), `src/context/AuthContext.tsx`,
   `src/routes/ProtectedRoute.tsx`, layout Header + content (`src/layouts/AppLayout.tsx`),
   bảng `users`, RLS theo `user_id` trên mọi bảng dữ liệu. Header điều hướng 4 trang
   (Kế hoạch/Chặng/Hoạt động/Địa điểm — xếp theo thứ tự từ tổng tới chi tiết); route mặc
   định là `/plans`.
3. ✅ **Item Manager** (`src/pages/ItemsPage.tsx`, hiển thị là "Hoạt động" — tên bảng/route/
   service vẫn giữ `items` để khớp schema) — CRUD hoạt động qua modal
   (`src/components/ItemFormModal.tsx`), **1 hoạt động chọn được nhiều địa điểm theo thứ
   tự** qua `DualListPicker`. Địa điểm là **không bắt buộc** (schema cho phép, và Plan
   Builder cần tạo nhanh hoạt động rỗng rồi bổ sung sau). **Thời gian bắt đầu - kết thúc**
   dùng `DatePicker.RangePicker` (`showTime`, `allowEmpty={[false, true]}` — được phép chỉ
   nhập giờ bắt đầu); khi đã có cả 2 mốc thì 2 ô "Giờ/Phút" (thời lượng) chuyển sang
   read-only và hiện giá trị suy ra từ khung giờ. Giá dùng `InputNumber` định dạng số
   nghìn. List hiện dạng lưới
   (`src/components/ItemCard.tsx`: ảnh bìa lấy từ địa điểm đầu tiên có ảnh, tối đa 2 badge
   địa điểm + "+N địa điểm", chân thẻ ghi **chặng nào · kế hoạch nào**), bấm vào thẻ mở
   `src/components/ItemDetailModal.tsx` (từ đó bấm tiếp địa điểm → `LocationDetailModal`
   → ảnh mở `MediaViewer`, xem mục "Chuỗi modal xem sâu").
   - **Nhóm hiển thị**: `Segmented` 3 mức — Không nhóm / Theo kế hoạch / Theo chặng. Việc
     gom nhóm làm ở **client trên đúng những dòng đã tải** (nhóm lớn dần theo mỗi lần tải
     thêm), không đổi truy vấn.
   - **Bộ lọc**: 2 `MultiSelectFilter` (kế hoạch, chặng — cả 2 đều search + phân trang
     riêng, danh sách chặng bị giới hạn theo kế hoạch đang chọn qua `reloadKey`) + chip
     "Chưa gắn chặng" + ô search debounce 300ms lọc ở tầng Postgres. Bộ lọc chặng nếu có
     thì **thắng** bộ lọc kế hoạch (nó vốn đã nằm trong các kế hoạch đó); chip "Chưa gắn
     chặng" loại trừ 2 cái kia.
     ⚠️ Hàng lọc nằm trong `PageHeader` — Card đó `overflow-hidden` nên thứ gì rộng quá
     bị **cắt mất chứ không cuộn được**. Vì vậy `Segmented` (3 mức nhóm, antd không cho
     xuống dòng) phải bọc trong khung `no-scrollbar overflow-x-auto`, và ô search dùng
     `w-full sm:w-[210px]` chứ đừng ép `style={{ width }}` cứng.
   - **Phân trang**: `listItemsPage` + `IntersectionObserver` trên ô mồi cuối lưới
     (`ITEMS_PAGE_SIZE = 12`); mỗi lần đổi bộ lọc là 1 "phiên" (`requestRef`), phản hồi
     của phiên cũ bị bỏ qua. Nhãn chặng/kế hoạch nạp theo nhu cầu bằng
     `listUnitsByIds`/`listPlansByIds` vào cache dạng ref + `labelVersion` để ép render
     lại (**đừng** quay lại kiểu tải hết `listUnits()`/`listPlans()` một lượt).
   - Lưới hỗ trợ **kéo-thả sắp xếp lại** (dnd-kit `rectSortingStrategy`) lưu vào
     `items.order_index` qua `reorderItems()`; kéo-thả **chỉ bật khi đang xem trọn vẹn
     danh sách gốc** — không lọc, không nhóm, **và đã tải hết** (`!hasMore`). Thiếu vế
     cuối thì `reorderItems()` ghi lại index 0..n cho vài chục dòng đang tải và giẫm lên
     thứ tự của phần chưa tải.
4. ✅ **Unit Manager** (`src/pages/UnitsPage.tsx`, hiển thị là "Chặng" — tên bảng/route/
   service vẫn giữ `units`/`unitTypes` để khớp schema) — CRUD chặng qua modal
   (`src/components/UnitFormModal.tsx`): chọn/tạo/xoá "loại" động (chip có ô "Thêm loại"
   ngay tại chỗ), **giờ bắt đầu + giờ kết thúc (2 `DatePicker` riêng) + khoảng thời gian
   giờ/phút (mặc định 6h)** — nhập giờ kết thúc thì 2 ô khoảng thời gian bị khoá vì
   `end_date` được ưu tiên; modal có dòng xem trước "chặng chạy từ ... tới ...", và **chọn
   hoạt động** qua `DualListPicker`. Picker chỉ hiện hoạt động **chưa gắn chặng nào hoặc
   đang gắn chính chặng đang sửa** (tránh "cướp" ngầm hoạt động của chặng khác). Prop
   `showItemPicker={false}` để ẩn picker khi modal mở từ Plan Builder. List hiện dạng lưới
   (`src/components/UnitCard.tsx`), bấm vào thẻ mở `src/components/UnitDetailModal.tsx`.
   `src/services/units.service.ts` điều phối gán/gỡ hoạt động qua
   `assignItemsToUnit`/`unassignItemsFromUnit` (export từ `items.service.ts`); sau mỗi
   create/update/delete, `UnitsPage` gọi lại `loadData()` để đồng bộ `items` (vì unit_id của
   item có thể đổi) thay vì tự vá state cục bộ.
5. ✅ **Tổng cost + thời lượng của chặng** — tính động qua `unitStats()` (xem
   `src/shared/utils/planStats.ts`), hiện ở `UnitCard` (3 ô: số hoạt động / thời lượng /
   chi phí), `UnitDetailModal` (3 `StatTile`), header mỗi lane trong Plan Builder, và mỗi
   chặng trong Tổng quan kế hoạch. Thời lượng cộng từ `itemDurationMinutes()` của từng hoạt
   động (khung giờ nếu có, không thì `duration_minutes`) + khoảng nghỉ `break_minutes`.
6. ⏳ Gọi OpenRouteService tính khoảng cách + thời gian di chuyển giữa các hoạt động trong chặng
7. ⏳ Vẽ bản đồ + tuyến đường trong trang Tổng quan kế hoạch (react-leaflet, đã cài sẵn)
8. ✅ **Plan Manager** (`src/pages/PlansPage.tsx`) — danh sách kế hoạch dạng lưới
   (`src/components/PlanCard.tsx`: khoảng thời gian/số ngày/số chặng/số hoạt động/tổng chi
   phí), mỗi thẻ là `<Link>` sang trang chi tiết. `PlanFormModal` giờ **chỉ nhập metadata**
   (tên/thời gian/mô tả) — tạo xong `PlansPage` điều hướng thẳng vào
   `/plans/:planId?tab=build`. Tổng chi phí tính động bằng `planTotals()`, **không** lưu cột
   cứng, khớp mục Data model.
9. ✅ **Plan Workspace** (`src/pages/PlanDetailPage.tsx`, route `/plans/:planId`) — chỗ làm
   việc chính, thay cho việc phải nhảy qua 3 trang để sửa 1 kế hoạch. Trang tự tải `plan` +
   toàn bộ `units`/`items`/`locations`/`unitTypes` rồi điều phối mọi thao tác ghi; **3 tab**
   chọn bằng `Segmented`, lưu ở query param `?tab=` (`overview` mặc định | `build` |
   `schedule`):
   - **Tổng quan** (`src/components/plan/PlanOverview.tsx`): hero tối gradient (tên kế
     hoạch + khoảng ngày + 4 `StatTile` chặng/hoạt động/tổng chi phí/tổng thời lượng),
     timeline lịch trình theo từng chặng (mỗi hoạt động 1 dòng: cột giờ + chấm timeline +
     tên + chuỗi địa điểm + giá + ảnh bìa), sidebar "Phân bổ chi phí" (thanh % theo từng
     chặng) và "Địa điểm ghé qua" (gom trùng, đếm số lần).
   - **Xây dựng** (`src/components/plan/PlanBoard.tsx`): board kéo-thả. Lane 0 = **kho hoạt
     động chưa gắn chặng** (`LIBRARY_LANE`, có ô search), các lane sau = chặng theo đúng
     `order_index`, lane cuối = ô "Thêm chặng" (tạo nhanh bằng tên, hoặc chọn chặng đã có
     mà chưa gắn kế hoạch nào). **2 chế độ kéo** (xem mục "Drag & drop" ở trên):
     "Sắp chặng" — lane thu hẹp (232px), hoạt động rút thành 1 dòng (`BoardItemRow`),
     kéo tay cầm ⠿ ở header lane để đổi thứ tự chặng (ghi qua `onReorderUnits`);
     "Sắp hoạt động" — lane 268px với thẻ đầy đủ (`BoardItemCard`), kéo hoạt động giữa
     các lane / lên xuống trong lane. Ở **cả 2 chế độ**, mỗi hoạt động có nút "Chuyển
     tới…" (`MoveMenu`) chọn chặng đích hoặc kho — đây mới là cách chính để đổi chặng,
     kéo ngang qua chục lane là thao tác cực nhất của board. Menu ⋯ mỗi lane để sửa/gỡ
     khỏi kế hoạch/xoá chặng; tạo & sửa hoạt động ngay trong board qua `ItemFormModal`.
   - **Lịch trình** (`src/components/plan/PlanTimeline.tsx`): gantt vẽ **đúng tỉ lệ thời
     gian** trên khoảng ngày của kế hoạch (bắt buộc kế hoạch phải có start/end date).
     - Cột trái là nhãn chặng (sticky-left), phần phải là dải thời gian; **cả 2 nằm trong
       cùng 1 khung cuộn 2 chiều** để hàng ngày/giờ sticky-top và cột nhãn sticky-left hoạt
       động đúng — đừng tách thành 2 khung cuộn riêng.
     - Thứ tự hàng = `order_index` của chặng (**không** sắp lại theo giờ bắt đầu), để khớp
       tab Xây dựng/Tổng quan. Kéo tay cầm ⠿ trước tên ở cột nhãn để sắp lại thứ tự chặng
       (hoặc hoạt động trong 1 chặng) — xem `useRowReorder.ts`; chặng chưa xếp lịch không
       có hàng nên `mergeOrder()` ghép thứ tự mới vào danh sách đầy đủ trước khi ghi DB.
     - Nền vẽ **sọc xen kẽ theo khung 4 giờ** (`BAND_HOURS`, `TimeBands`) để đọc được
       "đang nhìn buổi nào" mà không phải dóng lên hàng giờ; rê chuột trên gantt có đường
       **gạch đứt** dóng lên tận hàng ngày/giờ kèm nhãn `HH:mm` (`HoverGuide`).
     - Kéo giữa thanh = dời chặng (giữ nguyên độ dài), kéo 2 mép = đổi giờ bắt đầu/kết thúc,
       snap 15 phút, tối thiểu 30 phút, kẹp trong khoảng kế hoạch. Mỗi lần thả ghi
       `start_date` + `end_date` + `duration_minutes` (giữ 3 cột luôn nhất quán) qua
       `patchUnitTimes()`.
     - Mở rộng 1 chặng (chevron) để thấy hoạt động bên trong thành thanh con: hoạt động
       chưa có giờ riêng vẽ mờ (giờ **dự kiến** suy ra từ chặng qua `computeItemSchedule`),
       kéo/kéo-mép nó sẽ ghi `start_time`/`end_time` thật qua `patchItemTimes()`.
     - Cột **"Chưa xếp lịch"** bên phải chứa chặng chưa có `start_date` **hoặc** nằm ngoài
       khoảng thời gian kế hoạch; kéo từ đó vào lịch để xếp giờ, kéo thanh ngược ra đó để
       gỡ (`start_date = end_date = null`, giữ `duration_minutes`).
     - Zoom bằng **slider** (2 → 100 px/giờ, bước 2) + 2 nút ± (nhảy 5 nấc); lần đầu mở
       tự chọn mức vừa khung qua `fitZoom()`. Toolbar thay dòng hướng dẫn kéo-thả cũ bằng
       các badge số liệu thật của kế hoạch (khoảng ngày, số ngày, chặng đã xếp/tổng, số
       hoạt động, tổng thời lượng, tổng chi phí).
   - Mọi thao tác ghi đi qua helper `commit()` của trang: **cập nhật state trước** cho UI
     phản hồi tức thì, lỗi thì báo + `loadData()` để state không lệch DB. `moveItem()` là
     chỗ dễ sai nhất — nó ghi lại `order_index` cho **cả lane nguồn lẫn lane đích**, và khi
     thả về kho thì `unassignItemsFromUnit()` (đặt `order_index` về 0) rồi mới
     `reorderItems()` để thứ tự trong kho không bị mất sau khi tải lại.
     - Tab Lịch trình: bấm (không kéo) vào 1 thanh/nhãn mở `UnitDetailModal`/
       `ItemDetailModal` (chỉ xem) — phân biệt bấm với vừa-kéo-xong bằng
       `wasDraggedRef` của `useTimelineDrag` (đọc đồng bộ trong `onClick`, vì pointer
       không `setPointerCapture` nên trình duyệt luôn bắn thêm `click` sau mỗi lần kéo).
       Hoạt động giữ tông màu của chặng cha nhưng **độ đậm quy theo GIÁ** (
       `priceShadeIndex(price, maxPrice)` + `itemColorInUnit()`, 4 sắc thái — thang theo
       căn bậc hai vì chi phí du lịch lệch rất mạnh): nhìn gantt là đoán được tiền đổ vào
       đâu, thay cho cách xoay vòng theo thứ tự trước đây. `maxPrice` lấy trên **toàn kế
       hoạch** để 2 chặng cạnh nhau so sánh được với nhau.
       Panel "Chưa xếp lịch" ngoài chặng-trong-kế-hoạch-nhưng-
       chưa-có-giờ còn hiện thêm nhóm **chặng chưa gắn kế hoạch nào** (`freeUnits`,
       chấm màu trung tính) — kéo thẳng vào gantt sẽ vừa gắn vào kế hoạch này (qua
       `onAttachAndScheduleUnit`/`attachAndScheduleUnit()`) vừa xếp giờ trong 1 lần thả.
   - Tab Xây dựng: lane chặng + thẻ hoạt động bên trong giờ tô màu khớp đúng bảng màu
     của tab Lịch trình (`unitColor(laneIndex - 1)` + `itemColorInUnit()`, threading qua
     `PlanBoard` → `BoardLane` → `BoardItemCard`) — border + nền lạt cho lane, viền trái
     màu cho từng thẻ hoạt động; lane kho vẫn trung tính.
   - **Nhân bản chặng/hoạt động**: nút "Nhân bản" trên `UnitCard`/`ItemCard`/
     `UnitDetailModal`/`ItemDetailModal` (icon `Copy`) mở modal **tạo mới** với field mồi
     từ bản gốc, qua prop `cloneFrom` (tách biệt với `unit`/`item` — prop đó vẫn quyết
     định edit-hay-create) của `UnitFormModal`/`ItemFormModal`. Chặng nhân bản **không**
     mang theo danh sách hoạt động (items độc quyền 1 chặng, mang theo sẽ cướp mất của
     bản gốc); hoạt động nhân bản **có** mang theo địa điểm (không độc quyền).
   - **Chia sẻ kế hoạch cho tài khoản khác cùng sửa**: nút "Chia sẻ" (chỉ chủ sở hữu thấy)
     trên `PlanDetailPage` mở `src/components/plan/ShareModal.tsx` — mời theo email qua
     `src/services/collaborators.service.ts` (bảng `plan_collaborators`, xem mục Data
     model), và bật/tắt link xem trước công khai qua `setPlanShareToken()` trong
     `plans.service.ts`. `PlanCard`/`PlansPage` hiện badge "Được chia sẻ" và ẩn nút xoá
     khi `plan.user_id !== user.id` (kế hoạch của người khác chia sẻ tới).
   - **Link xem trước công khai** `/p/:token` (route đăng ký ngoài `ProtectedRoute` trong
     `App.tsx`, không qua `AppLayout`): `src/pages/SharedPlanPage.tsx` gọi
     `src/services/sharedPlan.service.ts` (RPC `get_shared_plan`, không dùng
     `units.service.ts`/`items.service.ts` vì 2 file đó luôn lọc theo `auth.uid()`), tái
     dùng các sub-component đã export của `PlanOverview.tsx`
     (`UnitTimelineCard`/`ItemTimelineRow`/`CostBreakdown`/`VisitedLocations`) để giao
     diện không lệch giữa 2 trang, chỉ bỏ mọi callback sửa/xoá.
   - `src/shared/components/DurationInput.tsx` — khối "giờ + phút" gộp chung 1 field
     (thay 2 `InputNumber` tách rời trước đây) trong `UnitFormModal`/`ItemFormModal`,
     làm việc trên tổng số phút (`value`/`onChange` đều là `number` phút).

## Việc cần làm tiếp theo (ngay bây giờ)

- 🔴 **Chạy `supabase/fix-rls-recursion.sql`** (hoặc chạy lại `schema.sql`, đã đồng bộ) —
  sửa lỗi *"canceling statement due to statement timeout"* khi đăng nhập bằng tài khoản
  KHÁC tài khoản chủ. 4 hàm helper của tính năng chia sẻ (`is_plan_collaborator`,
  `unit_is_shared_with_me`, `item_is_shared_with_me`, `owner_shared_with_me`) trước đây là
  `security invoker`, tạo **đệ quy RLS**: policy `plans` gọi hàm → hàm đọc
  `plan_collaborators` → policy bảng đó subquery ngược `plans` → … Postgres không bắt được
  vòng lặp vì nó đi qua 1 hàm, nên chỉ phình theo cấp số nhân tới khi hết `statement_timeout`.
  Chủ sở hữu không thấy lỗi vì vế `auth.uid() = user_id` của `OR` đúng ngay ở mọi dòng của
  mình nên hàm gần như không bị gọi; tài khoản khác thì vế đó sai ở **mọi** dòng.
  Cách chữa: đổi cả 4 hàm sang `security definer set search_path = public` — an toàn vì mỗi
  hàm tự lọc theo `auth.uid()` người gọi và chỉ trả `boolean`. **Đừng đổi ngược lại.**
- **Chạy lại `supabase/schema.sql`** trong Supabase SQL Editor — đợt này thêm bảng
  `plan_collaborators`, cột `plans.share_token`, 6 hàm SQL mới (`is_plan_collaborator`,
  `unit_is_shared_with_me`, `item_is_shared_with_me`, `owner_shared_with_me`,
  `find_user_id_by_email`, `get_shared_plan`) và cập nhật lại RLS của
  `plans`/`units`/`items`/`item_locations`/`locations`/`unit_types` để mở quyền cho
  collaborator; script dùng `if exists`/`if not exists`/`or replace` nên chạy lại nhiều
  lần vẫn an toàn. Chưa chạy thì tính năng "Chia sẻ" (mời cộng tác + link xem trước công
  khai) sẽ lỗi hoàn toàn (bảng/hàm/cột chưa tồn tại).
  Đợt sau đó `get_shared_plan` trả thêm `locations.description` (modal chi tiết địa điểm
  mở được từ link công khai) — chưa chạy lại thì mọi thứ vẫn chạy, chỉ là địa điểm xem
  trên link chia sẻ không có mô tả.
- Bật Google OAuth provider thủ công trong Supabase Dashboard (xem mục "⚠️ Bước thủ công
  bắt buộc" ở trên) — bắt buộc trước khi test đăng nhập được
- Deploy Edge Function `resolve-maps-link` (xem mục "⚠️ Bước thủ công bắt buộc" thứ 2 ở
  trên) — bắt buộc để ô dán link Google Maps giải mã được link rút gọn
- Làm tiếp bước 6 (OpenRouteService tính khoảng cách/thời gian di chuyển giữa các hoạt
  động trong 1 chặng, cache vào bảng `unit_routes` qua `unitRoutes.service.ts` đang là
  stub) rồi bước 7 (vẽ tuyến đường lên bản đồ trong tab Tổng quan của kế hoạch —
  `react-leaflet` + `leaflet` đã cài sẵn, dùng lại `src/components/LocationsMap.tsx`)
