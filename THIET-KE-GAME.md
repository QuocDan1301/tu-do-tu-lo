# Tài liệu thiết kế game "Tự Do Tự Lo"

> "Làng Phố" là tên ngôi làng trong game (ghi trên giấy tờ, trường học, bệnh viện), không phải tên game. Khoá lưu dữ liệu vẫn là `langpho.*`, đừng đổi kẻo mất tiến trình của người chơi.
>
> Game online mô phỏng cuộc sống ở làng quê và phố thị Việt Nam. Nhiều người chơi cùng sống trong một thế giới chạy liên tục theo giờ thật: kiếm sống, phát triển bản thân, yêu đương, cưới hỏi, nuôi con.

Ngày chốt: 03/12/2026

---

## 1. Tầm nhìn cốt lõi

| Hạng mục | Quyết định |
|---|---|
| Nền tảng | Web, chơi trên trình duyệt. PC trước, điện thoại sau |
| Đồ họa | **3D khối thật, nặn liền khối, có vân bề mặt** (không lộ chỗ ghép, không góc cạnh, không giống đồ chơi), góc nhìn thứ ba sau lưng nhân vật, camera xoay được. Màu ấm áp, vải, gỗ, đất, ngói có vân nhẹ, nắng có đổ bóng, sương mờ phía xa. **Nhân vật kiểu dễ thương (gần Animal Crossing, Story of Seasons):** cao bằng 3 cái đầu, đầu to tròn, cằm thon (V-line), thân ngắn, tay chân mũm mĩm, mắt to có đốm sáng, má hồng, tóc phồng lọn to, quần áo hơi rộng; tô kiểu hoạt hình 3 nấc sáng, chỗ tối ngả cam hồng. Mọi mô hình dựng bằng code, không dùng file mô hình ngoài. Hình 2D vẽ vector chỉ còn dùng cho biểu tượng trong bảng, tranh treo tường và thảm. |
| Bối cảnh | Việt Nam: làng quê đồng bằng và thị xã |
| Trọng tâm | Cân bằng nông thôn và thành thị, xây dựng cả một cuộc đời |
| Chế độ chơi | **Online, nhiều người chung một thế giới**, 100-300 người/server |
| Thu nhập | Chơi miễn phí, chỉ bán đồ trang trí (quần áo, kiểu tóc, nội thất). **Không bán sức mạnh, tiền game hay tăng tốc** |

## 2. Thời gian và vòng lặp gameplay

- **2 giờ ngoài đời = 1 ngày trong game** (1 giờ game = 5 phút thật, 1 phút game = 5 giây thật).
- Đồng hồ thế giới do server giữ và **chạy liên tục**, kể cả khi người chơi offline.
- **Không tua khi ngủ.** Ngủ theo thời gian thật; người chơi có thể thoát game trong lúc nhân vật ngủ.
- **Lịch:** 4 mùa × 7 ngày = **1 năm 28 ngày** (≈ 56 giờ thật ≈ 2,3 ngày ngoài đời). Có Tết, Rằm, mùa gặt, mùa mưa bão.
- **Nhân vật chính và vợ/chồng không già, không chết.**
- **Khởi đầu:** 20 tuổi, sống cùng bố mẹ (NPC) ở quê. Ngã rẽ đầu tiên: ở lại làm nông, học ở trường làng lấy giấy khen để lên phố học đại học, hoặc lên phố đi làm.
  - **Đã làm (tài khoản và ngoại hình):** mở game lần đầu là màn hình tạo tài khoản: đặt tên (2 tới 20 chữ, không trùng trên cùng máy), chỉnh ngoại hình, rồi vào làng. Ngoại hình gồm nam nữ, 5 mức cao thấp, 5 mức ốm mập, màu da, 26 kiểu tóc (11 kiểu thường, 15 kiểu Hàn Quốc ở `client/src/g3d/hairkr.ts`, chỉ nặn khi mở bảng chỉnh), râu, khuôn mặt (`shared/avatar.ts`, bảng ở `client/src/myface.ts`, màn hình mở đầu ở `client/src/welcome.ts`). Đồng phục công an, bác sĩ, y tá không cho chọn. Vào chơi rồi vẫn đổi được: bảng thông tin (P), tủ quần áo, tiệm cắt tóc.
  - **Đã làm (tủ đồ):** tài khoản mới chỉ có một bộ cố định (áo thun kem, quần sẫm), lúc tạo tài khoản không chọn được quần áo, mũ, kính. Muốn thêm thì mua ở sạp quần áo cô Bích trong chợ làng (mở cả đêm): ướm thử trên người rồi mới trả tiền. Mỗi bộ gồm kiểu và màu, màu khác là bộ khác, mua rồi là của mình mãi. Giá 110.000đ tới 260.000đ một bộ, mũ nón 50.000đ tới 80.000đ, kính 120.000đ (`shared/wardrobe.ts`, lưu ở `langpho.tu.v1`). Người chơi từ trước giữ bộ đang mặc.
  - **Tài khoản nằm trên máy** (`client/src/account.ts`, tối đa 6), chưa có mật khẩu. Người đang chơi dùng các khoá `langpho.*`, người khác được gói trong `langphoacc.data.<mã>`. Người chơi cũ tự thành một tài khoản, giữ nguyên dữ liệu. "Chơi lại từ đầu" chỉ xoá người đang chơi. Khi có server: chuyển danh sách lên đó, thêm đăng nhập, server kiểm tra lại bằng `nameProblem`, `cleanAvatar`.
  - **Đã làm (nhà bố mẹ):** người chơi mới bắt đầu trong nhà số 4, Xóm Đông (`PARENTS` ở `shared/family.ts`): mẹ ở nhà trông vườn, bố là thợ rèn (6 giờ tối về ăn cơm, sáng ra lò; lò vẫn dùng được cả đêm), hai em Bé Bo và Bé Dế. Có giường riêng, trồng được trong vườn nhà. Mỗi buổi sáng, trưa, tối xin bố mẹ được một bữa không mất tiền. Có đất riêng rồi thì vào game ở đất mình, bán đất thì về lại nhà bố mẹ.
  - **Việc đầu tiên** (`shared/guide.ts`, thẻ ở góc trên trái, `client/src/guide.ts`): chào bố mẹ, xới 3 ô (tặng 4 gói hạt đúng mùa), gieo, tưới (200.000đ), ăn cơm nhà, đi học một tiết (300.000đ), nuôi con gà đầu tiên (3 bao cám), thu hoạch (3 gói hạt), đem bán (500.000đ), mua đất (10 gỗ, 15 củi), dựng nhà. Làm trước cũng được tính. Người chơi đã có đất từ trước thì không hiện.
  - **Bản online:** mọi người chơi mới cùng là con nhà số 4 thì không hợp; khi làm server cần chia người mới vào nhiều gia đình khác nhau.
- **Chỉ số (mức vừa phải):** Năng lượng, Đói, Sức khỏe, Tâm trạng, Tiền, cùng các Kỹ năng (trồng trọt, chăn nuôi, câu cá, giao tiếp, chuyên môn...).
- **Mỗi ngày có 3 động lực:** kiếm tiền, phát triển bản thân, vun đắp quan hệ. Một ngày không làm hết được mọi thứ, người chơi phải chọn.

### Khi người chơi offline
- Nhân vật **rời khỏi thế giới**: không đói, không ốm, không bị phạt.
- Tài sản **vẫn chạy**: cây vẫn lớn, vật nuôi vẫn lớn, con vẫn lớn, lãi tiết kiệm vẫn tính.
- Người khác vẫn ghé nhà và để lại tin nhắn được.
- Mở game lại có bảng "Trong lúc bạn vắng mặt..." tóm tắt những gì đã xảy ra.

## 3. Kinh tế và sự nghiệp

### Nông thôn
- **Trồng trọt:** lúa, rau màu, cây ăn quả. Cày, gieo, tưới, bón, gặt theo mùa.
- **Chăn nuôi:** gà, vịt, lợn, trâu bò. Cho ăn hằng ngày, thu trứng, sữa, thịt.
- **Đánh bắt:** ao cá riêng, câu cá ngoài sông (minigame câu cá).

### Thành thị
- **Lao động tự do:** shipper, xe ôm, phụ hồ, bốc vác. Không cần bằng cấp. *Chơi thật trên bản đồ.*
- **Công sở:** nhân viên → trưởng nhóm → quản lý → giám đốc. *Đi làm theo ca, có vài tình huống cần quyết định.*
- **Chuyên môn cần bằng cấp:** bác sĩ, giáo viên, kỹ sư, luật sư. Phải học đại học trong game. *Đi làm theo ca, có tình huống.*
- **Kinh doanh:** quán phở, cà phê, tạp hóa. Thuê mặt bằng, nhập hàng, thuê người chơi khác làm nhân viên. *Chơi thật.*

### Thị trường
- **Thương lái NPC** luôn thu mua với **giá sàn**, dao động theo cung cầu toàn server. Không bao giờ ế hàng.
- **Chợ người chơi:** tự đặt giá bán cho nhau, thường cao hơn giá NPC.
- Tiền tệ: đồng (VNĐ trong game).

## 4. Xã hội và gia đình

- **Kết hôn chỉ với người chơi khác.** NPC là bố mẹ, người bán hàng, chủ thuê, thương lái...
- **Các nấc quan hệ:** quen → bạn → thân → hẹn hò → đính hôn (dạm ngõ, ăn hỏi) → cưới.
  - Điều kiện: đủ điểm thân thiết, có chỗ ở, đủ tiền làm đám cưới.
  - Đám cưới là sự kiện mời người chơi khác đến dự.
- **Con cái:** lớn qua 5 giai đoạn (sơ sinh, chập chững, đi học, thiếu niên, trưởng thành), **mỗi giai đoạn 7 ngày game** (≈ 14 giờ thật). Trưởng thành sau ≈ 1 năm game ≈ 3 ngày ngoài đời.
  - Con trưởng thành thành **thành viên gia đình (NPC)**: phụ làm ruộng, trông quán, đi làm gửi tiền về.
  - Được nuôi dạy tốt (cho ăn, chơi cùng, cho đi học) thì con giỏi hơn và lương cao hơn.
- **Ly hôn:** chia đôi tài sản chung, con ở với một bên theo thỏa thuận. Nếu một người **không online quá X ngày thật** (dự kiến 14 ngày), người còn lại được đơn phương ly hôn và giữ con.
- **Tương tác khác:**
  - Chat gần (bong bóng trên đầu), nhắn tin riêng, danh sách bạn bè, tặng quà.
  - Chặn, báo cáo, lọc từ ngữ.
  - Thuê mướn: làm chủ làm thợ, hợp đồng thuê làm.
  - Sự kiện và lễ hội chung: Tết, hội làng, đám cưới, chợ phiên, trò chơi dân gian.

## 5. Thế giới

- **Bản đồ:** 1 xã quê và 1 thị xã, nối bằng quốc lộ.
  - **Xã:** vài xóm, đồng ruộng, sông, ao, chợ xã, đình làng, trường học (một trường chung, không chia cấp).
  - **Thị xã:** phố chính, khu văn phòng, bệnh viện, trường đại học, khu trọ, mặt bằng kinh doanh.
- **Chia khu** (mỗi khu là một "phòng" trên server) để chịu tải 100-300 người.
- **Đi lại:** trong từng khu thì đi bộ hoặc chạy xe. Giữa quê và phố đi qua **bến xe**: xe buýt theo giờ cố định, hoặc xe riêng (xe đạp → xe máy → ô tô) nhanh hơn, tốn ít giờ game hơn.
- **Đất đai:** số lô có hạn (ruộng, nhà, mặt bằng, căn hộ) để mua hoặc thuê. Đất có giá trị thật. Làng sắp hết lô trống thì tự mở thêm xóm, tới 300 nhà mỗi server; đầy nữa thì mở server mới.
- **Người mới chưa cần đất ngay:** ở phòng trọ, có tiền mới mua lô; vợ chồng ở chung một nhà. *(Phòng trọ chưa làm.)*
- **Chỗ đông (chợ, đình):** chỉ vẽ vài chục người gần nhất, đông quá thì tách thành hai phiên song song. *(Làm cùng lúc với server.)*
- **Nhà cửa:** ở nhà bố mẹ → thuê trọ → mua nhà/đất → xây sửa, nâng cấp. **Tự mua và sắp xếp nội thất**, khách ghé thăm thấy được.

## 6. Kỹ thuật

| Phần | Công nghệ |
|---|---|
| Client | Three.js + TypeScript + Vite |
| Server thời gian thực | Node.js + Colyseus. Mỗi khu bản đồ là một room |
| Cơ sở dữ liệu | PostgreSQL |
| Bản đồ | Tiled (định dạng JSON) |
| Cấu trúc code | Monorepo: `client/`, `server/`, `shared/` (kiểu dữ liệu và quy tắc dùng chung) |

**Nguyên tắc:**
- **Server quyết định mọi thứ** (server-authoritative). Client chỉ gửi ý định, server kiểm tra rồi mới thực hiện. Chống gian lận.
- **Thời gian tính từ đồng hồ thật của server.** Cây lớn và con lớn được tính lại theo mốc thời gian, không cần mô phỏng từng giây khi offline.
- **Dữ liệu nội dung tách khỏi code:** cây trồng, vật phẩm, nghề, giá cả nằm trong file dữ liệu, để chỉnh cân bằng không cần sửa code.

**Đồ họa:**
- **3D liền khối, tự nhiên**: người, con vật, thân cây nặn thành một khối liền; tán cây có lá thật, mái tranh có từng lớp rơm; mọi cạnh bo nhẹ; tông màu ấm áp hoài niệm (vàng lúa, xanh mạ, nâu đất, ngói đỏ). Từ bản này game bỏ hẳn hình 2D nhìn từ trên xuống.
- Claude dựng mọi mô hình bằng code từ các khối cong (hộp bo góc, trụ, cầu, thân thon, lá, tán cây, mái ngói lượn, mái tranh), gộp theo vật liệu cho nhẹ máy. Làm món mới thì dùng các khối này, không dùng hộp vuông thô. Vật nhỏ ít múi, vật to nhiều múi; mức hiện tại khoảng 450–600 nghìn tam giác mỗi khung hình ngoài trời (trong nhà khoảng 90 nghìn). Một người nặng khoảng 27–34 nghìn, nên khu nào đông người thì phải canh con số này.
- Đơn vị bản đồ vẫn là ô 64×64 (luật chơi trong `shared/` không đổi); trong cảnh 3D, 1 ô = 1 đơn vị.
- **Các file dựng hình** (`client/src/g3d/`):
  - `core.ts`: khối cơ bản đã bo tròn, vật liệu, biển chữ, gộp khối. `shapes.ts`: khối cong mềm (thân cành thon, lá, tàu cau, tán cây, gối đệm, mái tranh, mái ngói âm dương, bờ nóc cong, bạt sạp).
  - `models.ts`: nhà, cổng, rào, cây, chuồng, con vật, chợ, 4 mức sạp của người chơi, cỏ cây mọc sẵn.
  - `items.ts`: dụng cụ theo mức, vật phẩm, cây trồng theo từng giai đoạn, phao câu.
  - `sculpt.ts`: công cụ nặn khối liền (hoà các khối vào nhau, tạo da, tô màu). `body.ts`: thân, đầu, quần áo của 6 người, có xương (có xương phụ ở vai, khuỷu, cổ tay, gối để chỗ gập uốn mềm, và xương ngón để tay nắm được cán). `hair.ts`: tóc theo lọn. `face.ts`: vẽ mặt (nền mặt dùng đúng mã màu da của cổ và tay). Vật liệu hoạt hình của người là `toon()` trong `core.ts`: người không tự đổ bóng lên mình, chỉ tối đi khi đứng dưới bóng vật khác. `person.ts`: ghép người và động tác đi, chạy, làm việc.
  - `nature.ts`: thân cây, tán lá, bụi cây, gốc cây, rơm, con vật liền khối.
  - `furniture.ts`, `room.ts`: đồ nội thất và gian phòng.
  - `land.ts`: mặt đất, ao, cảnh xa quanh khu. `stage.ts`: camera, nắng, bầu trời, chữ nổi. `work3d.ts`: hình của việc làm vườn và câu cá.
- **Nhân vật:** 6 người mẫu, tham số (dáng, da, tóc, áo quần, giày, mũ, khăn) lấy từ `PRESETS` trong `client/src/art/character.js`; màn hình tạo nhân vật sau này dùng lại đúng các tham số này.
- Nhà cửa phong cách Việt (mô hình 3D ở `client/src/g3d/models.ts`):
    - Xã quê, theo 3 cỡ tăng dần: nhà tranh vách đất (4×2 ô) → nhà hai gian một chái bếp, mái ngói (5×2 ô) → nhà ba gian mái ngói (7×3 ô). So sánh ở `assets/buildings/so-sanh-nha-que.html`. **Đã duyệt:** cả ba nhà ở quê (nhà tranh, hai gian một chái, ba gian). Nhà phố và đồ trang trí vẫn chờ duyệt.
    - Thị xã: dãy phòng trọ mái tôn (6×2), tiệm tạp hóa (4×2), nhà ống ba tầng 2 màu (3×2). Các nhà thị xã mới có hình 2D cũ trong `client/src/art/building.js`, **chưa dựng 3D**.
    - Đồ trang trí: cây cau, cây chuối, đống rơm, chum nước, hàng rào tre, xe máy.
    - Cây trồng (`client/src/g3d/items.ts`): gói hạt giống; 56 loại cây và nông sản nặn ở `client/src/g3d/produce.ts` (rau bó, cây thân đứng, giàn leo, bụi, cây tán tròn, cây dáng riêng như chuối, dừa, thanh long), mỗi loại có các dáng hạt, mầm, cây non, cây lớn, chín, héo.
    - Đồ ở chợ (`client/src/g3d/models.ts`): 7 kiểu sạp hàng (có sạp hạt giống), nhà lồng chợ, cây đa có miếu, bảng tên chợ, biển chỉ đường, gánh hàng rong, quán nước, xe đạp, lồng gà.
    - Số ô là phần đất dự kiến công trình chiếm trên bản đồ; hình vẽ cao hơn phần chân đế.
    - Hai công cụ xem thử trong `tools/art/` và ảnh trong `assets/` là của bản 2D cũ, chỉ để tham khảo.

**Vai trò:** chủ dự án làm đạo diễn: duyệt ý tưởng, chơi thử, góp ý. Claude viết code và hướng dẫn cách chạy.

## 7. Lộ trình phát triển

| Giai đoạn | Tên | Nội dung | Kết quả chơi được |
|---|---|---|---|
| 0 | Chuẩn bị | Cài Node.js, Git, Tiled. Dựng khung monorepo client/server/shared | Mở trình duyệt thấy màn hình game |
| 1 | **Bước chân đầu tiên** | Đăng ký/đăng nhập, tạo nhân vật, 1 xóm nhỏ, nhiều người thấy nhau đi lại, chat gần, đồng hồ thế giới và ngày/đêm, lưu vào database | **Vài người cùng đi dạo trong xóm, chat với nhau** |
| 2 | Ruộng vườn | Chỉ số, túi đồ, trồng trọt theo mùa, thương lái NPC, tiền, ngủ, cây lớn khi offline | Trồng rau, bán lấy tiền |
| 3 | Lên phố | Thị xã, bến xe, nghề shipper, thuê trọ, cửa hàng NPC | Lên phố kiếm sống |
| 4 | Kinh tế người chơi | Chợ người chơi, chăn nuôi, câu cá, lô đất mua bán, nhà và nội thất | Kinh tế chung giữa người chơi vận hành |
| 5 | Sự nghiệp | Đại học, công sở, nghề chuyên môn, mở quán, thuê mướn người chơi | Đủ con đường sự nghiệp |
| 6 | Gia đình | Quan hệ nhiều nấc, hẹn hò, dạm ngõ/ăn hỏi, đám cưới, sinh con, con lớn, ly hôn | Trọn vòng đời gia đình |
| 7 | Lễ hội & ra mắt | Tết, hội làng, cửa hàng trang trí, hỗ trợ điện thoại, server thật, thử nghiệm kín | Bản beta |

**Thứ tự ưu tiên (chốt 07/12/2026):** làm phần ở quê trước; thị xã để sau.

**Đã có — xóm quê chơi thử (một người, chưa có server):**
- **Đường làng xóm Đông:** một con đường ngang, hai mép có cổng nhà (số lẻ mép trên 1-3-5, số chẵn mép dưới 2-4-6). Cổng ghi **số nhà và tên chủ nhà**; kiểu cổng theo nhà: nhà tranh → cổng tre, nhà hai gian → cổng gạch vòm cửa sắt, nhà ba gian → cổng mái ngói; nhà sàn → cổng tre; nhà cấp bốn, mái bằng, hai tầng → cổng gạch; nhà chữ L, nhà vườn → cổng mái ngói.
- **Sân nhà nối liền vào đường làng** (dựng theo khuôn đường xóm `shared/street.ts`, phép đặt sân ở `shared/placed.ts`): sân thật của sáu nhà số 1 tới 6 nằm ngay hai bên đường, khu rộng 89×37 ô. Đi thẳng qua cổng là vào sân, không bấm F, không chờ tải; đứng ngoài đường thấy đúng cây đang trồng, vật nuôi, chủ nhà trong sân, và đứng trong sân thấy lại đường. Nhà ở mép dưới đường được xoay nửa vòng cho cổng quay ra đường. Chỉ cửa nhà mới bấm F (trong nhà vẫn là phòng riêng). Rào ngăn các sân với nhau, không đi tắt được.
  - Vườn vẫn lưu theo toạ độ riêng của từng sân (`langpho.farm.v3` không đổi), lúc chơi mới đổi sang toạ độ đường, nên sau này dời nhà cũng không mất cây. Độ thân với chủ nhà và giờ chờ hái quả cũng giữ tên cũ.
  - Cho nhẹ máy: sân xa hơn 26 ô thì không vẽ, vật ở xa dùng bản ít khối và không đổ bóng (xem "Ba bản của một vật"), cỏ và gốc cây ở sân không đứng trong đó gộp thành một khối.
  - Khói bếp (`client/src/g3d/smoke.ts`) bay lên vào giờ nấu cơm: khoảng 5–7 giờ rưỡi, 10 giờ rưỡi–12 giờ, 16 giờ rưỡi–19 giờ rưỡi.
  - Xóm nào trong làng cũng nối sân như vậy: Xóm Nam, Bến Sông, Đồi Chè, Làng Nghề và mọi xóm mới mở.
- **Khuôn đường xóm** (`shared/street.ts`): khai báo dãy lô phía trên, dãy lô phía dưới đường là có cả xóm. Khuôn tự xếp sân, rào, đèn, lối ra và cây ở đất trống sau vườn. Giữa các lô chen được góc chung (`goc`), lối đi (`ngo`), đất công mở tới mép khu (`mo`: bờ sông, đồi chè, xưởng gốm), đất rào kín (`kin`). Hai dãy phải dài bằng nhau: đất nhà tranh 19 ô, nhà hai gian 26 ô, nhà ba gian 36 ô.
- **Làng tự mở thêm xóm** (`shared/homes.ts`, `shared/lanes.ts`):
  - Lúc nào cũng phải còn ít nhất 6 lô trống (`SPARE_LOTS`); thiếu thì mở xóm kế tiếp. 30 nhà có chủ thì có 2 xóm mới, 60 nhà: 5, 120 nhà: 12, 300 nhà: 32.
  - Xóm mới mọc về bốn phía: từ phố quán (đông), Làng Nghề, Bến Sông, Đồi Chè (tây). Cuối đường chưa mở thì có rào và biển "Sắp mở xóm mới".
  - Mỗi xóm có 8 hoặc 10 lô, theo 5 cách xếp (`TEMPLATES`), 40 tên gọi kèm góc chung và hàng cây riêng (`LOOK`), 3 kiểu cổng xóm. Số nhà theo xóm: xóm thứ ba là 301, 302…
  - **Lô trống** cỏ mọc hoang, có cột mốc và biển "ĐẤT BÁN" ghi số lô, cỡ đất, giá (12.000.000đ, 24.000.000đ, 45.000.000đ). Cây và ao thấy trên lô chính là cây và ao có được khi mua.
  - Chỗ của mỗi lô cố định dù làng đông hay vắng, nên vườn đã trồng không bị xáo.
  - Chủ nhà ở xóm mới là hàng xóm mẫu, tên tự đặt. Khi có server thì `setPeople` là số người chơi có nhà.
  - Thử nghiệm: bảng Dịch chuyển (**G**) có nút 30, 60, 120, 300 nhà (`client/src/people.ts`, lưu ở `langpho.dan.v1`).
- **Mua đất, dựng nhà** (luật `shared/estate.ts`, bảng `client/src/estate.ts`, mô hình `client/src/g3d/site.ts`, lưu ở `langpho.dat.v1`):
  - Bấm F ở biển "ĐẤT BÁN" để mua. Mỗi người giữ một lô. Nhà của dân làng có từ đầu (số 1 tới 24) không bán.
  - Mua xong có biển tên, nền nhà cắm cọc, trồng cây được ngay. Cây, cỏ, luống giữ nguyên chỗ nên dựng nhà không mất cây (`Area.soil`, `Area.tillAs`).
  - Bấm F ở biển tên để gọi thợ. **Lô nào cũng dựng được cả chín kiểu nhà**, không phụ thuộc cỡ đất (`BUILD` trong `shared/estate.ts`, mô hình ở `client/src/g3d/models.ts` và `houses.ts`). Thợ làm qua ba chặng: móng và cột, xây tường, lợp mái. Giá đất riêng: đất nhỏ 12.000.000đ, đất vừa 24.000.000đ, đất rộng 45.000.000đ.

    | Kiểu nhà | Dựng nhà | Thời gian | Trong nhà |
    |---|---|---|---|
    | Nhà tranh | 9.000.000đ, 20 gỗ, 30 củi | 1 ngày game | 8×5 ô |
    | Nhà cấp bốn (tường xanh, mái tôn) | 15.000.000đ, 15 gỗ, 40 củi | 1 ngày game | 9×6 ô |
    | Nhà hai gian | 22.000.000đ, 40 gỗ, 50 củi | 2 ngày game | 11×6 ô |
    | Nhà sàn (cột cao, mái lá, có thang) | 28.000.000đ, 90 gỗ, 30 củi | 2 ngày game | 12×6 ô |
    | Nhà mái bằng (sân thượng, bồn nước) | 35.000.000đ, 25 gỗ, 70 củi | 2 ngày game | 11×7 ô |
    | Nhà ngói chữ L | 42.000.000đ, 70 gỗ, 80 củi | 3 ngày game | 13×7 ô |
    | Nhà ba gian | 48.000.000đ, 80 gỗ, 80 củi | 3 ngày game | 14×7 ô |
    | Nhà hai tầng (ban công hoa giấy) | 70.000.000đ, 60 gỗ, 110 củi | 4 ngày game | hai tầng, mỗi tầng 13×8 ô |
    | Nhà vườn mái Thái | 95.000.000đ, 100 gỗ, 120 củi | 5 ngày game | 16×8 ô |

  - **Lướt xem nhà** (`client/src/swipe.ts`): mỗi kiểu nhà là một thẻ lớn có ảnh, giá, số ngày, cỡ phòng; món còn thiếu tô đỏ. Vuốt ngón tay, kéo chuột, bấm mũi tên, chấm tròn, thẻ bên cạnh, hoặc phím ← → (A D). Ở biển "ĐẤT BÁN" cũng lướt xem được, chưa có nút dựng. Thẻ đang trượt thì chưa nhận bấm, tránh dựng nhầm nhà.
  - **Nâng cấp nhà đang ở** (luật `shared/estate.ts`, bấm F ở hòm thư):
    - **Làm rộng:** tối đa hai lần, lần đầu nối gian bên trái, lần sau bên phải (`client/src/g3d/wings.ts`, sprite `chai_…`, chỗ đứng theo `WALLS` trong `shared/world.ts`). Mỗi lần trong nhà rộng thêm 2 ô, sâu thêm 1 ô (nhà hai tầng thì cả hai tầng). Giá khoảng 35% rồi 45% tiền dựng kiểu nhà đó, kèm gỗ, củi; thợ làm nửa số ngày dựng nhà. Trong lúc làm vẫn ở trong nhà được, vật nuôi vẫn ở chuồng. Đang đứng trong nhà lúc xong thì phòng rộng ra ngay.
    - **Lên cấp:** lên kiểu nhà kế tiếp trong bảng trên, chỉ trả phần chênh, một nửa gỗ củi, nửa số ngày; gian đã nối vẫn còn. Lúc dựng chưa vào nhà được, vật nuôi gửi hàng xóm. Nhà hai tầng lên nhà vườn thì từ hai tầng thành một tầng, đồ tầng trên và ban công vào kho.
    - Đồ đạc giữ nguyên (`refit` trong `shared/interior.ts`): cụm sát tường vẫn sát tường, cụm ở giữa giữ chỗ so với cửa; món vướng thì nhích sang chỗ trống gần nhất, hết chỗ mới vào kho. Luống nằm dưới gian mới thì thợ dọn, trả hạt và nông sản chín.
  - **Đổi kiểu nhà:** đang có nhà thì bấm F ở hòm thư, "Đổi kiểu nhà", bấm hai lần để dỡ nhà cũ. Dùng khi muốn nhảy thẳng lên kiểu nhà xa hơn hoặc về kiểu khác. Nửa tiền dựng nhà cũ (tính cả gian đã nối, gian nối mất theo) trừ vào tiền nhà mới; cây giữ nguyên, luống nào nằm dưới nền nhà mới thì thợ dọn (trả hạt, đưa nông sản chín về túi); đồ đạc vào kho; vật nuôi gửi hàng xóm tới khi xong (không ăn, không lớn, không đẻ).
  - Lúc còn là đất trống thì chừa chỗ cho kiểu nhà rộng nhất, nên dựng nhà lần đầu không mất luống nào. Có nhà rồi thì đất quanh nhà trồng được hết.
  - Dân làng ở các xóm mới cũng ở các kiểu nhà này (`LIKES` trong `shared/homes.ts`); 24 nhà đầu giữ kiểu cũ.
  - Nhà xong có cổng ghi tên, hòm thư, giếng, sân, chuồng trại. **Trong nhà và trong chuồng trống trơn**, người chơi tự mua đồ đạc, con giống. Vào game là đứng ở nhà mình.
  - Bán lại (hai lần bấm) được 80% giá đất và nửa tiền dựng nhà; cây để lại, đồ trong nhà vào kho của người chơi để bày ở nhà sau. Đang dựng dở thì chưa bán được.
  - Thử nghiệm: bảng Dịch chuyển (**G**) có nút "Nhận 50.000.000đ, 50 gỗ, 50 củi" và nút "Chơi lại từ đầu" (bấm hai lần, xoá mọi dữ liệu `langpho.*` trong trình duyệt). Bản online phải bỏ cả hai nút.
- **Xe ôm** (`client/src/travel.ts`): bác xe ôm ở bến xe và ở góc chung mỗi xóm mới, bấm F chọn khu hoặc xóm muốn tới, 20.000đ một cuốc.
- **Điện thoại** (`client/src/phone.ts`, giá ở `shared/phone.ts`): mua ở bưu điện Phố quán. Máy bàn phím 600.000đ (cuốc xe 25.000đ, có công đón), máy thông minh 3.500.000đ (cuốc 20.000đ, xe tới nhanh hơn); đổi máy được trừ nửa giá máy cũ. Phím Z mở máy, chọn nơi đến rồi gọi. Lên xe mới trả tiền, huỷ không mất tiền.
- **Xe ôm tới đón** (`client/src/cab.ts`, đường chạy ở `shared/cab.ts`): bác xe ôm chạy từ đầu đường tới mép đường gần khách, đợi hai phút rưỡi, chở khách đi, tới nơi thả xuống rồi quay đầu về. Gọi trong nhà thì bác đợi ngoài đường; tự sang khu khác thì bác chạy theo. Đi xe ôm ở bến cũng được chở tới nơi như vậy.
- **Cây bụi mọc sẵn** (`shared/verdure.ts` tính chỗ mọc, `client/src/g3d/garden.ts` nặn cây): bụi chuối hai kiểu (có buồng chín, mới trổ bắp), đu đủ, cỏ lau, cây hoa giấy mọc dựa rào và mép khu; khoai môn ở bờ ao; hàng dâm bụt, chuối hoa, hoa mười giờ, sả, dứa ven đường. Đất trống sau vườn và đồng ngoài làng cũng có. Không mọc trong sân nhà (đất để người chơi trồng), không chắn lối đi, cửa, cổng, quầy. Cây thêm vào cuối danh sách vật thể nên dữ liệu lưu cũ không đổi. Bụi chuối có buồng và đu đủ hái ăn được, mỗi cây một ngày game một lần. Không dùng bụi tre, mía trang trí.
- **Chế độ nhẹ** (`client/src/quality.ts`): tự bật trên điện thoại (màn hình cảm ứng nhỏ), giảm độ nét, bóng đổ, số đèn, mưa, cây xa, vật nuôi. Xem thử trên máy tính bằng cách thêm `?nhe` vào địa chỉ. Chưa có nút cảm ứng để đi lại.
- **Bố cục mỗi sân nhà:** cổng quay ra đường, lối đất đi lên, hàng cau hai bên lối, sân (đất hoặc gạch), ngôi nhà, vườn rau, giếng, cây bưởi, ao sen (đất vừa, đất rộng), khu chuồng trại, chủ nhà đứng trong sân. Chỉ cửa nhà mới bấm F.
- **Ba cỡ đất** (cỡ đất quyết định vườn, ao, chuồng; không quyết định kiểu nhà; bảng `PLOT_SPEC` trong `shared/village.ts`):

  | Đất | Đất tổng (ô) | Phần vườn | Phần chuồng | Sân trước | Đất xới được | Ao | Hàng cau | Cây bưởi |
  |---|---|---|---|---|---|---|---|---|
  | Đất nhỏ | 19×11 | 14×11 | rộng 5 ô | sân đất nhỏ | 92 đến 107 ô, tuỳ nhà | không | 1 cặp | 1 |
  | Đất vừa | 26×14 | 18×14 | rộng 8 ô | sân gạch vừa | 156 đến 175 ô, tuỳ nhà | ao nhỏ | 2 cặp | 2 |
  | Đất rộng | 36×17 | 24×17 | rộng 12 ô | sân gạch rộng | 274 đến 293 ô, tuỳ nhà | ao sen lớn | 3 cặp | 5 |

  Quanh mỗi vườn có rào tre cho biết ranh đất; ngoài rào là đồng cỏ, đường làng chạy trước cổng, ruộng và xóm nhà phía xa (chỉ để nhìn). Biển tên khu ghi kèm cỡ đất, ví dụ "Nhà số 1" và dòng phụ "Nguyễn Văn Bảy, đất 19×11 ô".
- **Trung tâm làng** (`trung_tam`, 53×20 ô): đi hết đường làng về phía phải (có biển "Trung tâm") là tự sang, không cần bấm F; quay ra mép trái là về đường làng. Có đình làng (mái ngói đầu đao, rồng chầu mặt trời, cột son, đèn lồng) sau sân gạch có lư hương và cờ hội năm màu, ao sen trước đình, cây đa với quán nước, giếng làng (múc nước tưới được), nhà văn hoá có cột cờ, bồn hoa, ghế đá. **Bảng tin làng:** đứng trước bấm F để xem ngày, mùa này gieo được hạt gì và giờ họp chợ phiên. Đình và nhà văn hoá chưa vào trong được. Ở ngã tư có biển gỗ chỉ bốn hướng; đi hết đường nào là tự sang khu đó: **tây** về đường làng, **bắc** ra đồng ruộng, **đông** ra bến xe, **nam** sang xóm Nam.
- **Trường học Làng Phố** (trường chung của làng, **không chia tiểu học hay trung học**; trong khu trung tâm, bên trái đình làng; mô hình ở `client/src/g3d/school.ts`): cổng trường có biển tên hai mặt, tường rào thấp, sân gạch, dãy lớp học mái ngói có bốn lớp và phòng giữa, khẩu hiệu "Tiên học lễ, hậu học văn", đồng hồ, cột cờ, cây phượng nở đỏ, ghế đá; bên kia đường là bãi bóng đất có hai khung thành tre. Có cô giáo và năm học trò áo trắng, khăn quàng đỏ (mẫu người `PUPILS` trong `client/src/art/character.js`, không nằm trong bảng chọn nhân vật; `size` của người trong khu làm cho nhỏ hơn). **Trống trường:** đứng trước bấm F để đánh, lời báo đổi theo giờ (vào lớp, ra chơi, tan trường, buổi tối thì nghỉ).
- **Bên trong lớp học** (`lop_hoc_1` tới `lop_hoc_4`; dữ liệu ở `shared/school.ts`): đứng trước cửa từng lớp bấm F để vào, F ở cửa để ra lại đúng chỗ đó. Mỗi lớp có bảng xanh viết phấn bài riêng (chia lớp theo môn, không theo khối: Tiếng Việt, Toán, Tự nhiên, Ca dao), bàn đôi ghế băng, bàn giáo viên, tủ sách, góc tranh vẽ, cửa sổ hai bên, 6 tới 7 học trò đang ngồi học (có em giơ tay) và thầy hoặc cô đứng lớp. Đứng trước thầy cô bấm F để **nghe giảng** một câu; bài lớp Tự nhiên nhắc luôn mẹo tưới cây. Không trang trí được phòng này. Người ngồi dùng `sit` của `Npc`; kiểu phòng `lop_hoc` trong `Room.style`.
- **Học hành, xếp loại, lên thành phố** (luật ở `shared/study.ts`, câu hỏi ở `shared/questions.ts`, giao diện ở `client/src/school.ts`; lưu ở `langpho.hoc.v1`):
  - **Học kỳ:** mỗi mùa là một học kỳ. Ngày 1 tới 5 lên lớp, ngày 6 và 7 thi. Trường nhận học trò từ 7:00 tới 17:00, không thu học phí.
  - **Tiết học:** tới gặp thầy cô bấm F, hoặc ngồi vào bàn rồi bấm E. Nghe giảng ngắn rồi trả lời 5 câu trắc nghiệm (phím 1 tới 4), mỗi câu 2 điểm, tốn 6 sức. Mỗi môn mỗi ngày một tiết. Mỗi môn có 8 bài xoay vòng, Toán ra số mới mỗi lần.
  - **Ôn bài:** bàn học trong nhà, giờ nào cũng được, mỗi ngày một lần, tốn 5 sức. Làm lại bài điểm thấp nhất, điểm cao hơn thì thay điểm cũ.
  - **Thi học kỳ:** thi tại lớp của từng môn, 10 câu, mỗi câu 25 giây, tốn 5 sức, chỉ thi một lần. Điểm ghi sau từng câu nên tải lại trang không thi lại được.
  - **Điểm môn** = (điểm trên lớp + 2 × điểm thi) : 3; học dưới 2 buổi thì buổi thiếu tính 0. **Hạnh kiểm** theo số ngày đi học: từ 4 ngày là Tốt, 3 ngày là Khá.
  - **Xếp loại** (cần thi đủ bốn môn):

    | Loại | Điểm chung | Môn thấp nhất | Ngày đi học | Giấy khen | Thưởng |
    |---|---|---|---|---|---|
    | Xuất sắc | từ 9 | từ 8 | từ 4 | Học sinh Xuất sắc | 600.000đ |
    | Giỏi | từ 8 | từ 6,5 | từ 4 | Học sinh Giỏi | 400.000đ |
    | Khá | từ 6,5 | từ 5 | từ 3 | Học sinh Tiên tiến | 200.000đ |
    | Trung bình | từ 5 | từ 3,5 | không xét | không | không |
    | Yếu | còn lại | | | không | không |

  - **Điều kiện lên thành phố:** 3 giấy khen, trong đó ít nhất 1 loại Giỏi trở lên, rồi đỗ **thi tốt nghiệp** (20 câu cả bốn môn, từ 6,5 điểm, tốn 15 sức, mỗi ngày thi được một lần). Đủ cả thì nhận **giấy báo nhập học**. Quầy vé ở bến xe xét từng điều kiện; thành phố chưa làm nên xe chưa chạy.
  - **Học bạ** (phím B): họ tên tự đặt, điểm từng buổi, xếp loại, giấy khen đã có, điều kiện lên thành phố. Giấy khen treo tường trong nhà mở ra giấy khen mới nhất. Người làng có nhắc tới danh hiệu của người chơi.
  - **Chưa làm:** đại học trên thành phố và các nghề cần bằng cấp.
- **Đồng ruộng** (`dong_ruong`, 40×26 ô, phía bắc trung tâm): đường đất chữ thập giữa đồng, 14 thửa lúa 3D (thửa mạ xanh, thửa sắp chín, thửa vàng trĩu bông), giữa các thửa có bờ cỏ đi được; mương nước có sen, vịt bơi, câu cá được; chòi canh, bù nhìn, đống rơm, hai con trâu, vài bác nông dân. Thửa chưa ai mua thì lúa là cảnh; mua rồi thì trồng trọt được (xem dưới).
  - **Mua ruộng** (`shared/ruong.ts`, bảng `client/src/ruong.ts`): 14 thửa, mỗi thửa có biển "Ruộng bán" ghi số thửa và số ô; lại gần bấm F (điện thoại: chạm nút) để mở bảng, mua được cả thửa khác trong bảng. Giá 200.000đ một ô: từ 3.200.000đ (16 ô) tới 9.600.000đ (48 ô). Mỗi người giữ nhiều nhất 4 thửa, bán lại được 80% giá (bấm hai lần); bán thì cây đang trồng trên đó mất theo.
  - Mua xong, lúa cảnh được dọn, thửa thành đất trống, biển đổi sang "Ruộng nhà" kèm tên. Cả thửa trồng được lúa, rau củ, cây ăn quả với cùng luật đất, nước, mùa vụ như vườn nhà. Múc nước ở mương hoặc ba chum nước cạnh đường. Bản đồ nhỏ và bản đồ tổng ghi số thửa; bảng thông tin nhân vật có dòng "Ruộng". Người làng không đi vào ruộng của người chơi.
  - Khi có máy chủ: thửa ruộng phải ghi chủ ở máy chủ, và cần thêm cánh đồng vì 14 thửa không đủ cho hàng trăm người.
- **Xóm Nam** (`xom_nam`, phía nam trung tâm): khu dân cư thứ hai, một con đường có sáu nhà số 7 tới 12 đủ ba kiểu nhà. Lối từ trung tâm làng xuống nằm giữa nhà số 9 và số 11. Có góc quán nước, ghế đá, hàng cau.
- **Hồ Trăng** (`ho_trang`, 48×30 ô, `shared/waters.ts`, mô hình `client/src/g3d/shore.ts`): từ đồng ruộng đi hết đường về phía đông. Hồ sen có bốn cầu gỗ để câu, đảo giữa hồ có cầu son và thuỷ đình, đường đi vòng quanh, thuyền nan, đàn vịt, lau sậy. Bác Ngư mua cá. Chỗ sâu nhất ở hai bên đảo.
- **Bãi biển** (`bien_xanh`, 60×34 ô, cùng tệp): từ phố quán rẽ xuống phía nam. Bãi cát, sóng vỗ vào bờ, cầu cảng dài ra chỗ nước sâu, ba tàu cá, thuyền thúng, dù và ghế nằm (ngồi, nằm được), hải đăng sáng đèn ban đêm, núi đá vôi ngoài khơi, hải âu. Dì Biển mua cá, chị Sương bán nước. Thuyền, tàu là cảnh, chưa đi được.
- **Bốn khu mở thêm** (`shared/hamlets.ts`), ba xóm có nhà dựng theo khuôn đường xóm:
  - **Phố quán** (`pho_quan`, từ xóm Nam đi về phía đông): tiệm xe chú Quyết, tạp hoá, cơm quê, bún, cắt tóc (đổi nhân vật), trạm y tế, bưu điện (chỉ để ngắm), cà phê võng, sân gạch có quán phở, chè, bánh mì, nướng, kem. Đông người nhất làng.
  - **Xóm Bến Sông** (`xom_song`, từ xóm Nam đi về phía tây): nhà số 13 tới 16, sông dài hết xóm, bốn cầu ao đi ra câu cá được, thuyền nan, vó bè, guồng nước, sân phơi cá, phơi lưới, miếu gốc đa.
  - **Xóm Đồi Chè** (`xom_doi`, từ đồng ruộng đi lên phía bắc): nhà số 17 tới 20, luống chè, chùa làng, tháp chuông.
  - **Làng Nghề** (`lang_nghe`, từ đồng ruộng đi về phía tây): nhà số 21 tới 24 và lô trống số 25, xưởng gốm, khung cửi, đan tre, giã gạo, sân thóc, xe bò, công nông.
- **Xe** (`shared/vehicle.ts`, `client/src/ride.ts`, mô hình `client/src/g3d/bikes.ts`, `motos.ts`): mua ở tiệm xe, chọn được 3 màu, tiệm mua lại nửa giá. **V** lên, xuống xe; xe để xa thì có người dắt tới. Giữ Shift để chạy hết tốc độ, Space bấm chuông, bấm còi. Xe có tăng tốc, trôi thêm một đoạn, nghiêng khi vào cua. Chạy qua các khu và vào sân nhà được; vào trong nhà thì tự dựng xe ngoài cửa. Đang chạy xe không dùng dụng cụ được. Chỗ dựng xe được lưu và hiện trên bản đồ nhỏ. Chưa có xăng, hỏng xe.

  | Xe | Giá | Nhanh gấp mấy lần chạy bộ |
  |---|---|---|
  | Xe đạp thồ | 1.200.000đ | 1,2 |
  | Xe đạp mini | 2.500.000đ | 1,4 |
  | Cup 50 (xe số) | 8.000.000đ | 1,5 |
  | Xe máy số | 9.000.000đ | 1,7 |
  | Dream (xe số) | 16.000.000đ | 1,8 |
  | Sirius (xe số) | 20.000.000đ | 2,0 |
  | Xe tay ga | 18.000.000đ | 2,0 |
  | Vision (tay ga) | 32.000.000đ | 2,0 |
  | Lead (tay ga) | 40.000.000đ | 2,1 |
  | Air Blade (tay ga) | 43.000.000đ | 2,3 |
  | Evo Grand (xe điện) | 21.000.000đ | 1,8 |
  | Feliz (xe điện) | 26.000.000đ | 2,0 |

  Tám mẫu có tên nặn riêng từng chiếc trong `client/src/g3d/motos.ts` (chỉ giống dáng, không vẽ nhãn hiệu). Tiệm xe chia bốn nhóm: xe đạp, xe số, xe tay ga, xe điện. Xe bày ở tiệm, bãi gửi xe, xe đỗ ven đường dùng cùng mẫu nhưng ít khối hơn (`parkedMoto`); xe ôm chạy Dream. Thêm mẫu mới: một dòng trong `VEHICLE`, một dòng trong `SEATING` và `TYRE`, một hàm dựng trong `MAKE`.
  Mỗi mẫu dựng thành hai nhóm: thân đứng yên và phần xoay theo cổ lái (càng, bánh trước, đầu đèn, tay lái, gương); `Bike.steer()` bẻ lái theo vòng cua, tay người lái bám theo. Đồ nghề nặn xe nằm ở `motokit.ts`: vỏ có gờ sắc (`hull`), tem dán ôm vỏ (`decal`), nẹp nổi (`trim`), đèn lõm trong hốc (`lens`). Mức giữ cho nhẹ máy: dưới 10.000 tam giác mỗi chiếc, xe đỗ dưới 7.000.
- **Hàng quán** (`shared/food.ts`, `client/src/dine.ts`, mô hình món `client/src/g3d/dishes.ts`): 10 loại quán, 28 món, giá 10.000đ tới 85.000đ, thêm 8 tới 64 sức. Ngồi vào bàn (**F**) rồi bấm **E** để gọi món của mọi quán gần đó, món bưng ra bàn; hoặc tới quầy bấm F, đứng ăn. Ăn từng miếng, món vơi dần, sức cộng theo từng miếng; đứng dậy giữa chừng thì ăn vội phần còn lại, không mất sức. Quán mở theo giờ của người bán. Dân làng ngồi quán cũng có món trước mặt và ăn uống.
- **Tám chuyện** (`shared/talk.ts`, `client/src/chat.ts`): **C** nói chuyện với người gần nhất, phím số để chọn chuyện. Câu chào, câu chuyện đổi theo giờ, mùa, thời tiết, khu, xe đang đi, món đang ăn và mức thân. Mỗi chuyện mỗi ngày +2 điểm thân, mời ăn uống +6 (một lần mỗi ngày). Mức: Mới gặp, Quen mặt (8), Quen thân (25), Thân thiết (60); lên mức được tặng hạt giống. Dân làng đứng gần nhau tự trò chuyện bằng bong bóng lời. Chuyện gia đình: kể nhà số mấy, ai là vợ, chồng, con, làm việc gì. Dân làng chỉ là bạn, không hẹn hò. **Người chơi nói chuyện với nhau** phải chờ phần online.
- **Làm thuê** (`lam` trong `shared/interact.ts`): 10 việc, bấm F ở chỗ làm, tốn 2 tới 6 sức, công 6.000đ tới 32.000đ, làm xong phải chờ 4 tới 12 giờ game mới có việc tiếp: hái chè, nặn gốm, canh lò, dệt vải, đan rổ, giã gạo, đảo thóc, kéo vó, trở cá khô, vá lưới.
- **Nằm võng** ở cà phê võng để hồi sức, võng đung đưa.
- **Bến xe** (`ben_xe`, 36×20 ô, phía đông trung tâm): bãi nhựa có vạch đỗ, nhà chờ mái tôn xanh với ghế ngồi và quầy vé, hai xe khách tuyến Làng Phố ⇄ Thành phố, xe ôm, quán nước. **Thành phố chưa làm:** hỏi quầy vé (F) chỉ được báo tuyến sắp mở, đường nhựa đi tiếp sang khu phường rồi mới tới barie. Chỗ nối sẵn cho sau này: `closed` của khu phường (đổi thành lối ra) và việc `ve_xe` trong `go()` ở `client/src/main.ts` (mở bảng mua vé).
- **Khu phường** (`khu_phuong`, 60×24 ô, `shared/ward.ts`; mô hình ở `client/src/g3d/ward.ts`): đi hết đường nhựa về phía đông bến xe. Phía bắc có công an phường, uỷ ban phường, bệnh viện, cả ba đều vào được bên trong; phía nam là công viên có đài phun nước. Barie và rào chắn đường lên thành phố dời từ bến xe sang mép đông khu này. Người trực ở ba nơi có mặt cả ngày lẫn đêm.
- **Phố ẩm thực** (`pho_am_thuc`, 52×26 ô, `shared/feast.ts`; mô hình ở `client/src/g3d/feast.ts`): phía bắc khu phường, đi lối nhựa giữa uỷ ban và bệnh viện. Có quán ốc cô Lài, lẩu chị Thu, nướng than hoa anh Tài, quán nhậu chú Phát, quầy bia hơi với sân bàn ngoài trời, xe trà chanh, xe bánh tráng nướng và sân khấu karaoke. Mở từ 10 giờ sáng tới 2 giờ đêm, đông nhất buổi tối; khách tới và về theo giờ riêng từng người.
- **Món nhậu**: thêm 21 món (ốc, nghêu, lẩu, đồ nướng, nem, lạc, bia hơi, rượu nếp, trà chanh, trà gừng…) trong `shared/food.ts`, dáng riêng từng món ở `client/src/g3d/dishes.ts`.
- **Tửu lượng** (`shared/tipsy.ts`): bia tính theo chai, rượu theo lít, mỗi thứ một cấp riêng. Bia cấp 1 uống được 3 chai, rượu cấp 1 được 1 lít, mỗi cấp thêm 1 chai (1 lít). Uống lẫn thì cộng phần của hai thứ. Một chai bia = 1, ly bia hơi = nửa chai, nậm rượu nếp = nửa lít, chai rượu gạo = 1 lít.
  - Tới giới hạn: nhân vật đi chữ chi, chậm hơn, người nghiêng ngả; màn hình chao theo (`Stage.sway`), máy bật chế độ bớt chuyển động thì chỉ nghiêng nhẹ. Hết chao khi vơi còn một nửa.
  - Quá giới hạn: ngất 5 giờ game (125 giây thật), giảm 10 sức khỏe, và thứ vừa uống lên một cấp. Tỉnh dậy là hết hơi men.
  - Ngừng uống 2 giờ game thì bắt đầu vơi, từ đầy tới tỉnh hẳn mất 8 giờ. Trà gừng, trà chanh, nước dừa giúp tỉnh nhanh. Còn hơi men thì không tự lái xe (vẫn gọi được xe ôm).
  - Lúc ngất (`client/src/faint.ts`): đang ngồi bàn thì gục xuống bàn, đang đứng thì ngã xuống đất. Người lớn trong làng ở gần (bạn cùng bàn, người thân trước) chạy lại cõng về đặt lên giường: nhà mình có giường thì về nhà mình, chưa có thì về nhà bố mẹ. Không có ai thì nằm đó tới lúc tỉnh. Tải lại trang lúc đang ngất thì nằm tiếp đúng chỗ đó. Tỉnh dậy trên lưng người ta thì bấm F mới xuống; không bấm thì được cõng về tới giường.
  - **Cõng bạn say ngất** (`shared/bear.ts` luật, `client/src/bear.ts`): lại gần người chơi đang ngất bấm **R** để cõng, đi bộ được qua mọi khu, vào nhà, lên lầu, ra ban công; bấm R lần nữa để thả xuống bất cứ đâu, cạnh giường trống thì đặt lên giường. Đang cõng đi chậm hơn (còn 72%), không dùng dụng cụ, không lên xe, không làm việc ở quầy. Chỗ thả luôn là chỗ đứng được. Người ngất chỉ xuống được khi đã tỉnh: còn say mà bấm F thì báo chưa xuống được, tỉnh rồi bấm **F** (Xuống). Được bạn thả ở đâu thì nằm đó, dân làng không cõng đi chỗ khác. Hai người cùng ngất thì nằm cạnh nhau.
  - Chưa có máy chủ nên "bạn bè" là các tài khoản khác trên cùng máy: sổ người ngất lưu chung ở `langphoacc.say` (giờ thật). Lúc ngất có nút "Vào vai bạn bè tới cõng" để đổi tài khoản; tài khoản kia vào thấy báo ai đang ngất ở đâu. Thử nhanh: bảng Dịch chuyển (**G**), mục "Thử say ngất, cõng nhau". Khi có máy chủ: thêm danh sách bạn bè và chỉ bạn bè mới cõng được.
  - Thực đơn ghi đã uống bao nhiêu trên giới hạn và báo trước nếu uống thêm sẽ ngất; gọi được nhiều chai một lượt, bỏ dở thì quán trả lại tiền. Cấp hiện ở bảng thông tin nhân vật. Dân làng là trẻ con, học sinh chỉ uống nước ngọt, và không ai được mời rượu bia qua bảng nói chuyện.
- **Cụng ly**: đang cầm ly mà có người ngồi cùng bàn thì bấm E, mỗi ly một lần, +5 vui và thân thêm một chút (mỗi ngày một lần với mỗi người).
- **Karaoke** (`shared/song.ts`, `client/src/karaoke.ts`): 16 giờ tới 1 giờ rưỡi đêm, 20.000đ một bài, 3 bài tự sáng tác. Bấm F (hoặc chạm nút) đúng lúc tiếng hát tới vạch; từ 75 điểm được khán giả thưởng 30.000–50.000đ, mỗi ngày một lần. Nhạc phát bằng tiếng tổng hợp, tắt được.
  - **Giấy tờ và dịch vụ** (luật `shared/papers.ts`, bảng `client/src/office.ts`, lưu ở `client/src/papers.ts`). Chỉ thêm lợi cho người có giấy, không ai bị phạt vì chưa làm.
  - **Công an phường:** căn cước 30.000đ (ghi họ tên, có ảnh; đổi tên 50.000đ), là giấy cần có trước khi làm bảo hiểm, giấy bán hàng, biển số và hiến máu. Biển số xe máy 150.000đ, gắn lên xe thật, bán lại được 60% giá thay vì 50%.
  - **Uỷ ban phường:** thẻ bảo hiểm y tế 300.000đ dùng 14 ngày game; giấy đăng ký bán hàng 500.000đ, làm một lần, sạp chợ phiên đông khách thêm 15%; trợ cấp 200.000đ khi còn dưới 100.000đ (tính cả tiền chờ ở sạp), 3 ngày xét một lần; xem sổ đỏ của lô đất.
  - **Bệnh viện** (27 ô ngang, bốn quầy đánh số): tiếp đón lấy số (50.000đ) → ngồi chờ loa gọi → phòng khám → xét nghiệm nếu cần (máu 90.000đ, X-quang 120.000đ, nội soi 300.000đ) → cầm phiếu kết quả về bác sĩ → lấy thuốc theo đơn ở nhà thuốc, hoặc nhập viện (800.000đ, nằm giường tới khi khỏi). Có bảo hiểm chỉ trả một phần năm. Truyền nước 300.000đ chỉ đỡ mệt. Hiến máu 7 ngày một lần, bồi dưỡng 200.000đ.
  - **Bệnh** (`shared/illness.ts`; `client/src/sick.ts`, `hospital.ts`, `health.ts`; lưu `langpho.benh.v1`): cảm lạnh (dầm mưa, trời lạnh), say nắng, rối loạn tiêu hoá (uống nước giếng), viêm dạ dày (nhịn đói, say xỉn ngất), đau lưng (làm kiệt sức), viêm phổi (cảm lạnh để lâu), sốt xuất huyết (muỗi đốt ban đêm). Người mới được an toàn 1 ngày, khỏi bệnh xong được an toàn 2 ngày. Ốm thì sức khỏe tụt dần, hồi sức chậm, đi chậm, có ho, hắt xì, không chết. Thuốc uống đúng giờ cho hết đơn (phím U). Không chữa thì lâu mới tự khỏi, riêng cảm lạnh thành viêm phổi.
  - **Kết hôn** (`shared/wedding.ts`, `client/src/wedding.ts`): cầu hôn bằng nhẫn (bạc 500.000đ, vàng 5.000.000đ) ở bảng P → người kia vào game trả lời → mỗi người có căn cước và giấy xác nhận tình trạng hôn nhân (10.000đ) → cả hai ký tờ khai ở uỷ ban phường → nhận giấy chứng nhận. Từ chối hoặc rút lời thì nhẫn được trả lại tiệm. Chưa có server nên hai người chơi là hai tài khoản trên cùng máy, sổ kết hôn ở `langphoacc.hon`. Chưa có đám cưới, ở chung nhà, ly hôn.
  - Việc làm thêm: chăm bồn hoa công viên, phụ gấp chăn màn ở bệnh viện, phụ xếp hồ sơ ở uỷ ban và công an.
  - Giấy tờ xem lại ở mục "Giấy tờ" trong bảng thông tin nhân vật (P). Trạm y tế ở phố quán vẫn còn.
- **Đồ vật bấm F để dùng** (bảng luật `USES` trong `shared/interact.ts`, phần chạy ở `client/src/interact.ts`): lại gần món nào thì món đó hiện dấu F, thanh gợi ý ghi việc sẽ làm (kèm giá, số sức hồi).
  - **Ngồi, nằm:** ghế đá, bàn ăn ở chợ, bàn học trong lớp, ghế, sập gỗ, giường. Ngồi hồi sức nhanh hơn đứng, nằm nhanh nhất; bấm F hoặc phím đi để đứng dậy. Lên giường từ 18 giờ tới 5 giờ là **ngủ tới 6 giờ sáng**, đầy sức (bản một người thì tua thời gian; bản online phải làm cách khác vì đồng hồ chung).
  - **Ăn uống có trả tiền:** phở 80.000đ (+60 sức), nước mía 35.000đ (+30), bánh 30.000đ (+25), cam 25.000đ (+20), quýt ở gánh hàng 20.000đ (+15), trà đá 10.000đ (+10). Không mất tiền nhưng phải chờ mới dùng lại: bưởi, chuối, quất (1 ngày game), chén trà (2 giờ game). **Bếp củi** nấu món rẻ nhất trong túi (rau, lúa, cá). Đang đầy sức thì không ăn được, khỏi phí.
  - **Đồ trong nhà:** tivi (3 chương trình, `client/src/g3d/tivi.ts`), quạt, tủ quần áo (đổi nhân vật), tủ chè (mở kho đồ), bàn học và tủ sách (mẹo trồng trọt lấy từ bảng cây trồng), đồng hồ, lịch, bàn thờ.
  - **Ngoài trời:** giếng, chum (múc đầy bình tưới), quả bóng sân trường (đá vào khung thành), xe đạp, xe máy, lư hương, cờ, hoa, cây, chuồng, biển chỉ đường. Các sạp chưa bán hàng thì chỉ xem.
  - Thêm món mới: ghi một dòng vào `USES`.
- **Chợ làng** (`cho_lang`, 42×23 ô, mô hình ở `client/src/g3d/market.ts`): đi hết đường làng về phía trái (có biển "Chợ" chỉ đường) là tự sang chợ, không cần bấm F; từ chợ đi ra mép phải theo đường đất là về đầu làng. **Sạp nào cũng mua bán được**; các sạp chỉ để ngắm (vải, quần áo, gốm, đồ tre, đồ chơi, hoa, nón, thịt, rau, cây giống) và nhà lồng "Hàng khô" đã bỏ, hình vẫn còn trong mã để dùng khi có hàng thật. Chợ có bãi lát gạch, nhà lồng mái ngói, cây đa có miếu nhỏ, **cổng chợ** tam quan (trụ vôi, mái ngói cong, biển hai mặt, đèn lồng đỏ, đi qua được ở giữa, hai bên nối rào tre). Hai dãy sạp hai bên **lối đi chính**: hạt giống chị Hoa, chú Ba thương lái, cá bà Tư, cá cô Lan (ngay sau cổng), con giống chú Năm, quần áo cô Bích, hai sạp bánh, hai sạp trái cây; bốn gánh quýt; **hàng ăn** phía tây nam (phở, chè, quán nước, bảy bộ bàn ghế); **bãi gửi xe** phía đông nam. Người bán, khách có `key` cố định nên thêm bớt sạp không lẫn tên và mức thân quen. Đi tiếp ra mép trái chợ là sang chợ phiên.
- **Chợ phiên — sạp của người chơi** (`shared/stall.ts`, `client/src/fair.ts`, mô hình ở `client/src/g3d/models.ts`): bãi đất nện bên trái chợ làng, hai dãy lô hai bên đường; hai lô có người bán trái cây, một gánh quýt, tám lô **"Lô trống"** cọc tre căng dây (bản online: người chơi khác thuê), bảng tên "Chợ phiên", quán nước. Lô của người chơi ở dãy trên gần lối vào; đứng trước lô bấm **F** ("Trông sạp của bạn") mở bảng sạp; F, Esc hoặc nút Đóng để đóng; lúc mở nhân vật đứng yên.
  - **Bày hàng**: bất kì món nào trong túi đồ (cỏ, củi, gỗ, cá, nông sản). Bấm "Bày hàng" ở ô trống, chọn món, số lượng (1, 5, 10, tất cả), đặt giá bằng nút − + (mỗi nấc 10% giá chợ, nút "Giá chợ" để trả về); món bày lên sạp rời khỏi túi. Ô đang bày cùng món thì bày thêm được. Mỗi ô có nút − + đổi giá và nút "Dọn về túi".
  - **Giá chợ** = giá chợ bán ra với rau quả, gạo, trứng; củi, gỗ bằng 1,25 lần giá lò rèn thu mua (củi 30.000đ một bó, gỗ 100.000đ một khúc); thứ khác 1,5 lần giá thu mua (cỏ không ai thu mua nhưng bán lẻ 10.000đ/bó); đặt tối đa gấp 3 giá chợ. Bảng nói ngay giá đang đặt là "Rẻ, bán rất nhanh" / "Vừa giá chợ" / "Hơi đắt, bán chậm" / "Đắt, ít người mua" / "Quá đắt, không ai mua" và khoảng bao nhiêu món mỗi giờ.
  - **Khách mua** chỉ lúc chợ họp, **6 giờ sáng tới 6 giờ chiều** giờ game; ở giá chợ mỗi ô bán khoảng 0,6 món/giờ × độ đông khách của sạp (nông sản mỗi khách mua 5 kg, trứng 10 quả); rẻ hơn thì nhanh hơn (nửa giá: nhanh gấp 1,75), đắt hơn thì chậm dần, đắt gấp 2,2 trở lên thì không ai mua. Tính theo đồng hồ game nên **vắng mặt vẫn bán** (tính tối đa 30 ngày gần nhất), tua thời gian cũng bán. Không ngẫu nhiên (bản online server tính lại được y hệt). Bán hết thì ô trống ra.
  - **Hộp tiền**: tiền bán bỏ vào hộp, ra sạp bấm "Thu tiền" mới vào túi tiền. Đang ở chợ phiên thì mỗi lần khách mua có số tiền vàng bay lên trên sạp; mở game mà lúc vắng mặt có bán thì có thông báo. Bảng có mục "Vừa bán" (8 lần gần nhất).
  - **Nâng cấp sạp**: hình sạp đổi ngay, hàng bày nằm trên mẹt (bày từ 3 món có 2 chồng, từ 8 món có 3 chồng):

  | Mức | Sạp | Ô hàng | Đông khách | Giá nâng |
  |---|---|---|---|---|
  | 0 | Chiếu trải đất: chiếu cói, 2 mẹt, biển bìa "Hàng nhà làm", ghế nhựa đỏ | 2 | ×1 | có sẵn |
  | 1 | Sạp tre: chân tre, mặt nan, ô vải xanh trắng, 4 mẹt | 4 | ×1,3 | 2.000.000đ |
  | 2 | Sạp gỗ mái bạt: quầy gỗ, mái bạt sọc xanh, biển "Sạp nhà", đèn bóng | 6 | ×1,6 | 6.000.000đ |
  | 3 | Ki-ốt mái ngói: tường gạch, kệ hai tầng, quầy đá mài, đèn lồng, biển "Phát Đạt" | 8 | ×2 | 15.000.000đ |

  Ô chưa mở hiện khoá kèm "Nâng lên … để mở". Dữ liệu sạp lưu trong trình duyệt (`langpho.stall.v1`).
- **Các khu nối liền thành một làng** (`shared/country.ts`): mọi khu nằm trên cùng một bản đồ lớn. Giữa hai khu là một đoạn đường làng (đất hoặc nhựa) có cây, hàng rào cây thấp và đèn hai bên; chung quanh là ruộng lúa, đám cây, bờ bụi, phía nam là biển. Đứng ở khu này nhìn thấy nhà cửa, người ở khu bên cạnh. Đi bộ hay đi xe thẳng qua, không tối màn hình: qua nửa đoạn đường thì khu bên kia thành khu đang đứng, mọi thứ trên màn hình giữ nguyên chỗ.
  - `country()` tự xếp ruộng, cây, đường theo vị trí các khu, mở thêm xóm thì xếp lại. `waysOf(khu)` là các đường nối, `carry()` đổi toạ độ từ khu này sang khu kia. Chỉ đi được trên đường nối, không đi vào ruộng.
  - `client/src/g3d/around.ts` dựng cảnh chung quanh dần dần theo khoảng cách, và dựng sẵn khu sắp sang (đất, mô hình, người) trong lúc còn đi trên đường. Nền đất vẽ ở luồng phụ (`paint.ts`, `paint.worker.ts`), kèm một bản thu nhỏ vẽ bằng bộ xử lý cho thảm cỏ dò màu, vì đọc ngược tấm lớn từ card hình làm khựng cả giây. Mọi việc dựng sẵn phải chia từng món nhỏ, xong một món thì xem còn giờ không.
  - Người ở khu bên cạnh vẫn đi lại, làm việc khi mình còn ở trên đường nối (`folkBeside` trong `folk.ts`). Vật nuôi của khu đó chỉ hiện khi đã bước sang.
  - Ra vào nhà, đi xe ôm và dịch chuyển nhanh thì vẫn tối màn hình một chút.
- Lối ra mép bản đồ (`exits` của mỗi khu, `exitAt` trong `shared/world.ts`): chỗ đường nối bắt đầu.
- **Khu chuồng trại** nằm bên phải mỗi lô đất: nền đất nện, rào tre bao quanh, rào ngăn với vườn có một khoảng hở làm lối vào. Chuồng chắn đường đi, con vật tự đi lại (đi, dừng, quay đầu; gà cúi mổ thóc), không chắn người chơi.

  | Đất | Chuồng | Vật nuôi |
  |---|---|---|
  | Đất nhỏ | chuồng gà sàn tre | 4 gà mái nâu, 2 gà trắng |
  | Đất vừa | chuồng gà, chuồng lợn xây gạch | 4 gà mái nâu, 2 gà trắng, 2 lợn, 3 vịt bơi dưới ao |
  | Đất rộng | chuồng gà, chuồng lợn, chuồng trâu mái rạ (có rơm, máng, cày) | 5 gà mái nâu, 3 gà trắng, 3 lợn, 1 trâu, 1 bò, 5 vịt bơi dưới ao |

  Mô hình chuồng và con vật ở `client/src/g3d/models.ts`; số chuồng, số con theo cỡ đất ở `PLOT_SPEC.pen` trong `shared/village.ts`. Con vật ở nhà dân làng chỉ để ngắm; con vật ở nhà người chơi là đàn thật, theo luật dưới đây.
- **Nuôi con vật** (luật `shared/livestock.ts`, bảng `client/src/herd.ts`, hình `client/src/g3d/pens.ts`, lưu ở `langpho.nuoi.v1`): mua con giống và cám ở quầy chú Năm, phía nam chợ làng; chú chở về tận chuồng. Chưa có nhà riêng thì nuôi gà ở chuồng nhà bố mẹ (chỉ gà, vì nhà không có ao); dựng nhà xong thì cả đàn tự chuyển sang chuồng nhà mới.

  | Con | Giá giống | Lớn sau | Ăn mỗi ngày | Con lớn cho | Bán con lớn | Cần |
  |---|---|---|---|---|---|---|
  | Gà | 100.000đ | 2 ngày | 1 suất | 6 trứng mỗi ngày (3.600đ một quả) | 400.000đ | nhà nào cũng nuôi được |
  | Vịt | 150.000đ | 3 ngày | 1 suất | 6 trứng mỗi ngày (2.800đ một quả) | 600.000đ | đất có ao (đất vừa, đất rộng) |
  | Lợn | 800.000đ | 4 ngày | 2 suất | | 2.000.000đ | đất vừa, đất rộng |
  | Bò | 8.000.000đ | 5 ngày | 4 suất | 1 chai sữa mỗi ngày (260.000đ) | 12.000.000đ | đất rộng |
  | Trâu | 5.600.000đ | 5 ngày | 4 suất | | 8.000.000đ | đất rộng |

  - **Ba cấp chuồng** (bảng `COOP_LV` trong `shared/livestock.ts`, hình `client/src/g3d/coops.ts`), nâng ở bảng chuồng (bấm F ở chuồng nhà mình; chuồng nhà bố mẹ thì không nâng được):

    | Chuồng | Cấp 1 | Cấp 2 | Cấp 3 |
    |---|---|---|---|
    | Gà vịt | sàn tre, 8 con | gỗ mái ngói, 12 con (2.000.000đ, 15 gỗ, 10 củi, 1 ngày) | trại hai tầng, 16 con (5.000.000đ, 30 gỗ, 25 củi, 2 ngày) |
    | Lợn | gạch mộc, 4 con | xây trát vôi, 6 con (5.000.000đ, 15 gỗ, 25 củi, 1 ngày) | trại có quạt, bồn nước, 8 con (11.000.000đ, 20 gỗ, 45 củi, 2 ngày) |
    | Trâu bò | mái rạ, 3 con | gỗ mái ngói, 4 con (9.000.000đ, 40 gỗ, 30 củi, 2 ngày) | trại có gác rơm, 6 con (20.000.000đ, 60 gỗ, 60 củi, 3 ngày) |

    Theo cấp 1, 2, 3: máng chứa đủ ăn 3, 5, 7 ngày; nền bẩn hết mức sau 3, 4,5, 6 ngày; con lớn giữ được 3, 4, 5 ngày trứng, sữa chưa lấy. Cấp 3 có đèn đêm.
    Mỗi lần thợ chỉ làm một chuồng; trong lúc làm đàn vẫn ở chuồng, ăn, đẻ như thường. Đổi kiểu nhà thì cấp chuồng giữ nguyên; bán nhà thì thu lại nửa tiền nâng cấp. Dáng chuồng trong sân theo `resettleCoops` (`shared/village.ts`), sprite `chuong_ga_2`, đang làm thì `xay_chuong_ga_1`.
  - Bấm F ở chuồng: có trứng, sữa thì lấy luôn; không thì mở bảng chuồng để đổ máng, xem từng con lớn tới đâu, bán (hai lần bấm).
  - Thức ăn: cám (25.000đ một bao, 4 suất) con nào cũng ăn. Gà vịt ăn thêm lúa, ngô, rau; lợn ăn rau, su hào, bí đỏ, ngô; trâu bò ăn cỏ cắt trong vườn, ngô. Máng chuồng cấp 1 chứa đủ ăn 3 ngày.
  - Con vật chỉ lớn, đẻ lúc máng còn thức ăn, tính cả khi thoát game. Hết thức ăn thì đứng chờ, không chết. Mỗi con giữ tối đa 3 ngày trứng, sữa chưa lấy. Chợ bán ra trứng gà 4.500đ, trứng vịt 3.500đ một quả.
  - Trứng, sữa bán cho chú Ba thương lái, bày ở sạp chợ phiên, nấu ở bếp; sữa uống ngay được. Bán nhà thì đàn vật nuôi tính tiền luôn.
  - **Thân thiết** (0 tới 5 tim): vuốt ve (lại gần bấm F, hoặc trong bảng chuồng) mỗi con mỗi ngày một lần được 1 tim; đặt tên lần đầu nửa tim; dọn chuồng cả đàn thêm một phần tư tim. Chuồng bẩn hoặc máng hết thì mỗi ngày mất nửa tim. Đủ 5 tim: trứng, sữa nhanh gấp rưỡi, bán được giá hơn 30%.
  - **Dọn chuồng:** nền bẩn dần, khoảng 2 ngày (chuồng cấp 1) thì thành "bẩn quá", trứng sữa chậm còn 70% cho tới khi dọn.
  - **Sinh sản** (cần chuồng còn chỗ; trứng đang ấp và con trong bụng cũng giữ chỗ):

    | Con | Cách | Bao lâu | Được |
    |---|---|---|---|
    | Gà | lấy trứng trong túi cho gà mái ấp, tối đa 3 quả một mẹ | 1 ngày | mỗi trứng 1 gà con |
    | Vịt | như gà | 1,5 ngày | mỗi trứng 1 vịt con |
    | Lợn | phối giống 400.000đ, cần thân từ 2 tim | 2 ngày | 2 tới 3 lợn con |
    | Bò | phối giống 4.000.000đ, từ 2 tim | 3 ngày | 1 bê |
    | Trâu | phối giống 2.800.000đ, từ 2 tim | 3 ngày | 1 nghé |

    Đang ấp thì chưa đẻ thêm trứng. Ấp và mang thai chỉ tiến triển lúc máng còn thức ăn. Con non chạy theo mẹ tới khi lớn được hơn nửa.
  - Chưa có: ốm và thú y, trâu kéo cày.
- **Vào trong nhà:** đứng trước cửa chính ngoài sân, bấm F để vào. Bên trong là gian phòng theo loại nhà; bấm F ở cửa để ra lại sân.

  | Nhà | Gian phòng (sàn) | Kiểu |
  |---|---|---|
  | Nhà tranh | 8×5 ô | một gian, vách đất khung tre, trần mái tranh, nền đất nện |
  | Nhà hai gian | 11×6 ô | hai gian tường vôi vàng, cột gỗ, nền gạch đỏ |
  | Nhà ba gian | 14×7 ô | ba gian vách gỗ có ô thoáng song gỗ, cột gỗ kê đá tảng, nền gạch Bát Tràng |
  | Nhà cấp bốn | 9×6 ô | tường xanh mát, nền gạch bông hoa |
  | Nhà sàn | 10×6 ô | vách ván dọc, sàn gỗ ván to, trần lá |
  | Nhà mái bằng, nhà hai tầng | 11×7 ô, 13×8 ô | tường kem, phào trần trắng, nền gạch men sáng |
  | Tầng trên nhà hai tầng | 13×8 ô | tường xanh nhạt, sàn gỗ, cửa xanh ra ban công |
  | Nhà ngói chữ L | 13×7 ô | như nhà hai gian, chia ba gian |
  | Nhà vườn mái Thái | 16×8 ô | tường trắng, chân tường ốp gỗ, sàn gỗ bóng |

- **Tầng trên nhà hai tầng** (khu `trong_nha_N_tren`, hình ở `client/src/g3d/stairs.ts`): cầu thang ở góc trong bên phải tầng dưới, đứng ở chân thang bấm F là bước lên bậc rồi sang tầng trên; ở ô thang có lan can bấm F để xuống. Mỗi tầng bày đồ riêng, tối đa 80 món. Không kê đồ được ở cầu thang và lối lên xuống. Bán hoặc đổi nhà thì đồ cả hai tầng vào kho. Nhà hai tầng của dân làng cũng lên được.
- **Ban công**: đứng ở cửa ban công tầng trên bấm F là bước ra ban công thật của ngôi nhà ngoài xóm (`balconyOf` trong `shared/interior.ts`), nên nhìn thấy đúng sân, đường, hàng xóm, thời tiết, ngày đêm. Chỉ đi trong lan can, bấm F ở cửa để vào lại. Trên ban công không cuốc đất, câu cá, nói chuyện hay lên xe. Zoom được như ngoài đường; mái và tường tầng trên tự ẩn khi che mất người.
- **Bày đồ ở ban công**: bấm E ở ban công nhà mình. Ban công là một phòng nhỏ riêng 304×72 px (`trong_nha_N_bancong`, `Room.open`), chỉ nhận bàn trà, ghế tựa, ghế đẩu, bàn học, sập gỗ, chậu quất, quạt cây, thảm đỏ; phải chừa lối trước cửa. Ngồi ghế, uống trà, hái quất, nhặt đồ (R) như trong nhà. Người đứng ngoài sân, ngoài đường nhìn lên cũng thấy đồ. Bán hoặc đổi nhà thì đồ ban công cũng vào kho. Ban công nhà dân có sẵn bàn trà, hai ghế và chậu quất.
- **Cửa ra nhìn từ trong nhà** (`client/src/g3d/room.ts`): cửa hai cánh, cùng màu với cửa nhìn từ ngoài sân: nhà tranh cửa liếp tre, nhà hai gian cửa gỗ sơn xanh, nhà ba gian cửa gỗ có song và đôi mắt cửa, lớp học cửa xanh có ô kính. Lại gần thì tự mở vào trong, đi xa thì khép lại.
- **Nhặt đồ trong nhà bằng tay** (không cần mở bảng): đứng cạnh món đồ, hoặc đứng trên chiếu, thảm, bấm **R** để nhặt lên. Món đồ đi theo trước mặt, ô xanh hoặc đỏ dưới sàn cho biết đặt được hay vướng; sát tường thì tự né sang bên. **R** xoay một góc vuông (đồ treo tường thì đổi độ cao), **F** đặt xuống, **X** cất đi, **Esc** trả về chỗ cũ. Đang bê mà rời nhà thì đồ về chỗ cũ. Ngồi, nằm, bật tivi theo đúng hướng đã xoay (`r` trong `Placed`, hàm `footprint`, `spotOn` ở `shared/interior.ts`).
- **Trang trí trong nhà:** ở nhà mình, bấm E (hoặc nút "Mua và bày đồ") để mở bảng đồ. Chọn đồ rồi bấm vào phòng để đặt: ô dưới chân xanh là đặt được, đỏ là vướng (có ghi lý do). Bấm vào đồ đã bày để nhấc lên dời chỗ; R hoặc chuột phải để xoay một góc vuông (đồ treo tường thì lật ngang); Del để cất vào kho; Esc để huỷ. "Cất hết vào kho" dọn sạch phòng.
  - 22 món có từ đầu (nhà dân làng chỉ dùng các món này; mục hiện giờ xem danh mục bên dưới): Thờ cúng (bàn thờ gia tiên, câu đối đỏ), Bàn ghế (sập gỗ, bàn trà ấm chén, ghế tựa, ghế đẩu, bàn học), Giường tủ (giường tre, tủ chè, tủ quần áo, kệ tivi), Bếp & vật dụng (bếp củi, chum gạo, quạt cây), Cây & thảm (chậu quất, chiếu cói, thảm đỏ), Treo tường (tranh gà trống, đồng hồ quả lắc, lịch, giấy khen, cửa sổ chấn song).
  - Luật đặt: đồ sàn phải nằm gọn trong sàn, không chồng lên nhau, chừa lối trước cửa, không đè chỗ người đang đứng; thảm trải dưới đồ khác được; đồ treo chỉ đặt trên tường hậu. Đồ sàn chắn đường đi; đồ cao che người đứng sau thì mờ đi. Mỗi nhà tối đa 80 món.
  - **Mua đồ** (luật `shared/furnish.ts`): nhà mới trống trơn, món nào cũng phải mua. Đặt xuống phòng mới trả tiền, chọn rồi bỏ thì không mất gì. Món đã mua cất đi nằm ở thẻ "Trong kho", lấy ra bày lại không mất tiền, hoặc bán được nửa giá (hai lần bấm).
  - Giá: bàn thờ gia tiên 2.500.000đ, câu đối đỏ 300.000đ, sập gỗ 3.500.000đ, bàn trà, ấm chén 900.000đ, ghế gỗ tựa 350.000đ, ghế đẩu 120.000đ, bàn học 1.200.000đ, giường tre 800.000đ, tủ chè 4.000.000đ, tủ quần áo 1.800.000đ, kệ và tivi 5.000.000đ, bếp củi 500.000đ, chum gạo 300.000đ, quạt cây 900.000đ, chậu quất 400.000đ, chiếu cói 200.000đ, thảm đỏ 500.000đ, tranh gà trống 250.000đ, đồng hồ quả lắc 1.500.000đ, lịch treo tường 60.000đ, giấy khen 80.000đ, cửa sổ chấn song 400.000đ.
  - Nhà dân làng có sẵn bộ đồ bày theo loại nhà (10 / 14 / 21 món, nhà đông người thêm 3 tới 10 món): dùng được (ngồi, nằm...) nhưng không dời, không lấy được.
  - Cách bày lưu trong trình duyệt ở `langpho.decor.v1`, đồ trong kho ở `langpho.kho_noi_that.v1`. Khi có server: chỉ chủ nhà (và người được cho phép) bày đồ, server kiểm tra lại bằng chính luật trong `shared/interior.ts` và `shared/furnish.ts`.
- **Danh mục nội thất (129 món)** (`shared/homeware.ts`: mỗi món một dòng gồm tên, kích thước, giá, cách dùng), chia 10 mục: Bàn ghế, Giường tủ, Bếp, Nhà tắm, Đồ điện, Vui chơi, Cây hoa, Thảm, Treo tường, Thờ cúng. Giá từ 45.000đ (ghế nhựa đỏ) tới 18.000.000đ (đàn piano). Ảnh trong bảng mua chụp từ chính mô hình 3D.
  - **Dùng được bằng phím F:** ngồi sofa, trường kỷ, ghế mây, ghế bập bênh (đung đưa)…; ngủ ở giường đơn, giường tầng (một người), giường gỗ, giường nệm, nệm trải sàn; nằm võng xếp, ngâm bồn tắm; nấu ăn ở bếp ga, lò vi sóng; uống nước ở tủ bếp, máy lọc nước (nước sạch, không lo đau bụng), tủ lạnh; bật tivi, máy tính, quạt, máy lạnh, máy giặt; đánh đàn piano, guitar, đàn tranh (mỗi lần một câu trong các bài karaoke); thắp hương ở tủ thờ, bàn thờ Ông Địa, bộ đỉnh đồng; kệ sách ôn bài, tủ áo và cây treo áo thay đồ, tủ ngăn kéo và két sắt mở kho. Món còn lại thì ngắm, có câu riêng.
  - **Đèn sáng thật:** đèn cây, đèn tre, đèn ngủ, đèn tường, đèn lồng, bể cá chiếu sáng quanh nó (nhiều nhất 4 đèn gần người, máy yếu 2); dây đèn nháy chỉ có quầng sáng. Đài và dàn loa phát nhạc khe khẽ tới khi tắt hoặc rời phòng.
  - **Ghế và bàn:** ghế rời kê cạnh bàn thì ngồi quay mặt vào bàn; ghế nặng (sofa, trường kỷ, ghế xoay…) nhìn theo hướng ghế.
  - **Ban công** chỉ bày được đồ hợp ngoài trời (`out` trong danh mục) và vừa bề sâu ban công.
  - Thêm món mới: thêm một dòng vào `WARES`, một hàm cùng tên vào `client/src/g3d/homeware.ts` hoặc `homeware2.ts`; màn hình, đèn, phần quay khai báo ở cuối `homeware2.ts`.
- Tên chủ nhà hiện là người mẫu; khi có server, lô đất thuộc về người chơi.
- **Bộ dụng cụ:** người chơi mới luôn nhận đủ 5 món ở mức Thường: cuốc, liềm, bình tưới, rìu, cần câu (người chơi cũ được phát thêm cần câu). Bấm 1 đến 5 để cầm, Space để dùng vào ô đất trước mặt (khung vàng mờ cho thấy những ô sẽ trúng). Chỉ dùng được trong vườn nhà: mọi ô đất trong rào vườn (sát rào, hai bên hông, sau lưng nhà, cạnh giếng, cạnh ao, dưới tán cây), trừ chỗ nhà, sân, lối đi, ao, chuồng trại, đồ đặt trên đất và ô có gốc cây còn đứng (luật ở `soilCells`, `freeCells` trong `shared/farm.ts`; mép ô bị lấn dưới 10 px thì vẫn trồng được); không dùng ở đường làng hay trong nhà.
  - Cuốc xới ô cỏ thành đất; chỗ có cỏ dại thì cuốc lật luôn cả cỏ (được cỏ vào túi), còn cành khô, gốc cây thì phải chặt bằng rìu trước. Cuốc vào ô đã xới (ô ngay trước mặt) thì lấp đất lại, trả về cỏ như ban đầu (mất luôn nước đã tưới), các ô đã xới khác trong tầm cuốc cũng được lấp; tốn sức như xới. Liềm phát cỏ dại (nhanh, ít tốn sức hơn cuốc). Bình tưới chỉ tưới đất đã xới (luống khô cạnh giếng, ao, chum thì còn nước là tưới, hết nước mới múc), đất ướt sẫm màu và khô lại sau 10 phút; hết nước thì đứng cạnh ao, giếng hoặc chum nước bấm Space để múc đầy. Rìu chặt cành khô và gốc cây.
  - **Chặt cây trang trí trong vườn nhà** bằng rìu: đứng cạnh gốc, quay mặt vào cây (có khung sáng quanh gốc) rồi bấm Space. Cây rung theo mỗi nhát, đủ sức chặt thì đổ và mất hẳn (không mọc lại); ô có gốc cây thành đất trống, xới được (dưới tán thì xới được cả khi cây còn đứng). Cây ở đường làng không chặt được. **Không còn bụi tre trang trí** ở vườn nhà, đường làng và chợ (bỏ hẳn; hình bụi tre vẫn còn trong bộ hình nhưng không đặt ở đâu); ranh vườn giờ chỉ là mép bản đồ, đất trống sát mép rộng ra thêm vài ô xới được. Dữ liệu lưu cũ được chuyển sang: cây đã đốn, gốc, cỏ đã dọn, đất xới, cây trồng vẫn giữ nguyên.

    | Cây | Sức chặt cần | Được |
    |---|---|---|
    | Cây chuối | 2 | 1 củi |
    | Cây cau | 5 | 1 gỗ, 2 củi |
    | Cây bưởi | 10 | 3 gỗ, 3 củi |

    Sức chặt mỗi nhát theo mức rìu (1, 2, 3, 4, 6): rìu thường chặt cây bưởi mất 10 nhát, rìu bạc 4 nhát.
  - Trong vườn mọc sẵn cỏ dại (cho cỏ), cành khô (cho 2 củi), gốc cây (6 sức, cho 1 gỗ 2 củi, chắn lối), gốc cây to (14 sức, cho 3 gỗ 4 củi, chắn lối, cần rìu bạc trở lên). Dọn xong thì sau một lúc chúng mọc lại (3 / 5 / 20 / 40 phút khi chơi thử), không mọc lại trên đất đã xới và không mọc đè lên người.
  - Mỗi nhát tốn sức (thanh "Sức", tối đa 100). Chơi thử: sức tự hồi 1 điểm mỗi 2,5 giây; bản online sẽ hồi khi ăn, ngủ. Làm hụt (không trúng gì) thì không mất sức.

  | Mức | Cuốc (ô mỗi nhát, sức) | Liềm (ô, sức) | Bình tưới (ô mỗi lần, bình chứa, sức) | Rìu (sức chặt, sức) |
  |---|---|---|---|---|
  | Thường | 1 ô, 4 | 1 ô, 2 | 1 ô, chứa 12, 2 | 1, 4 |
  | Đồng | 2 ô thẳng hàng, 4 | 2 ô, 2 | 2 ô, chứa 20, 2 | 2, 4 |
  | Bạc | 3 ô hàng ngang, 5 | 3 ô, 3 | 3 ô, chứa 32, 2 | 3 (chặt được gốc to), 4 |
  | Vàng | 3×2 ô, 6 | 6 ô, 3 | 6 ô, chứa 48, 3 | 4, 4 |
  | Kim cương | 3×3 ô, 7 | 9 ô, 4 | 9 ô, chứa 80, 3 | 6, 4 |

  Mức càng cao thì tính ra mỗi ô càng ít tốn sức. Hình dụng cụ đổi theo mức: lưỡi sắt cán gỗ mộc, rồi đồng, bạc, vàng, kim cương (lưỡi pha lê xanh có ánh lấp lánh); ô trên thanh dụng cụ có viền cùng màu.
- **Lò rèn:** lò rèn đầu xóm nằm ở mép trên đường làng, giữa nhà số 3 và số 5, có thợ rèn đứng trong lò cạnh cái đe. Đứng trước lò bấm F để mở bảng: xem tác dụng mức tiếp theo, giá, và rèn. Mỗi lần chỉ rèn một món; trong lúc rèn món đó vắng mặt trên thanh dụng cụ (hiện đồng hồ đếm ngược), rèn xong có thông báo, quay lại lò bấm "Nhận lại". Lò cũng mua củi (40.000đ) và gỗ (250.000đ).

  | Rèn lên | Tiền | Củi | Gỗ | Thời gian (chơi thử) |
  |---|---|---|---|---|
  | Đồng | 1.000.000đ | 10 | 2 | 30 giây |
  | Bạc | 3.000.000đ | 20 | 5 | 1 phút |
  | Vàng | 8.000.000đ | 30 | 10 | 2 phút |
  | Kim cương | 20.000.000đ | 50 | 20 | 3 phút |

  Người chơi mới có 1.500.000đ. Trong mã, tiền tính bằng nghìn đồng (1.500 là 1.500.000đ), chỗ nào hiện ra cũng qua `vnd` ở `shared/money.ts`. Củi, gỗ lấy bằng rìu trong vườn. Bản online nên kéo dài thời gian rèn (vài giờ) và thêm nguyên liệu quặng/than khi có mỏ, chợ.
- Chơi thử: dụng cụ, sức, tiền, túi đồ lưu trong trình duyệt (khoá `langpho.kit.v1`), đất đã xới, đã tưới, cỏ cây đã dọn lưu theo từng vườn (khoá `langpho.farm.v1`). Khi có server, server kiểm tra lại từng nhát bằng chính luật trong `shared/farm.ts` và `shared/tools.ts`.
- **Giao diện "hoành phi sơn mài":** các bảng là gỗ sơn then nâu đen, viền và chữ thếp vàng như biển treo trong nhà; nơi bày đồ trải giấy dó; phím bấm là nút giấy. Chữ tên khu dùng phông Sitka (có sẵn trên Windows), chữ thường dùng Segoe UI.
  - Góc trên trái: biển tên khu và dòng phụ. Mỗi lần bước vào một nơi, biển tên lớn hiện giữa màn hình khoảng hai giây rồi tắt.
  - Góc dưới trái: đồng xu chân dung nhân vật đang chơi, bấm vào để xem thông tin. Góc trên trái, dưới biển tên: bảng phím (trong nhà có thêm E trang trí; màn hình hẹp thì ẩn).
  - Góc trên phải, dưới đồng hồ: **bản đồ nhỏ** (`client/src/minimap.ts`), phía trên luôn là phía bắc, người chơi luôn ở giữa, thấy liền sang ruộng và khu bên cạnh. Mũi tên đỏ là mình và hướng mặt, quạt sáng là hướng camera; chấm hồng là người, chấm trắng nhỏ là vật nuôi, thoi vàng là chỗ mua bán, thoi trắng là cửa và cổng, mũi tên vàng ở mép là lối sang khu khác, số tròn là số nhà. Trong vườn hiện ô đất đã xới (nâu), đã tưới (nâu đậm), có cây (chấm xanh), chín (chấm vàng); cây bị đốn thì mất khỏi bản đồ. Bấm **M** hoặc bấm vào bản đồ nhỏ để mở **bản đồ lớn** cả khu có ghi tên; vẫn đi lại được khi đang mở; M, Esc hoặc nút Đóng để đóng. Trong nhà không có bản đồ nhỏ.
  - **Bản đồ toàn làng** (`client/src/worldmap.ts`, vị trí các khu tính ở `shared/worldmap.ts`): bấm **N**, hoặc nút "Toàn làng" trong bản đồ lớn; ở trong nhà cũng mở được bằng phím N (điện thoại thì ra ngoài rồi chạm bản đồ nhỏ). Một bức vẽ liền, không có ô viền: đường, ruộng, cây, sông biển đúng như ngoài trời, làng mở thêm xóm thì bản đồ tự dài ra. Kéo để xem chỗ khác, lăn chuột, chụm hai ngón hoặc nút + − để phóng; phóng gần thì hiện số nhà và chỗ mua bán. Bấm vào một khu để xem ở đó có gì, còn đất bán không, và đường đi (vạch vàng men theo đường làng). Nhà mình và nhà bố mẹ luôn có dấu xanh.
  - Giữa dưới: thanh dụng cụ (số phím, mức, lượng nước trong bình) và nút Kho đồ. Phía trên là gợi ý bấm F và thông báo ngắn. Trong nhà mình có nút vàng "Mua và bày đồ" ở góc trên phải; bảng trang trí mở ở cùng chỗ.
  - Màu: sơn then #2a1610, sơn đỏ nâu #5b2418, vàng thếp #d4a84b, giấy dó #f1e4c3, mực #2e2016, son đỏ báo vướng #e0583c. Toàn bộ nằm trong `client/index.html`.
- **Ánh sáng và hậu kỳ** (`client/src/g3d/post.ts`): cảnh vẽ ra một tấm trung gian rồi thêm bóng góc khuất (chân tường, gầm bàn, kẽ rào), vầng sáng quanh đèn, cửa sổ và chỗ nắng chói, tối nhẹ bốn góc, và chỉnh màu (chỗ chói dịu dần, bóng ngả lạnh, nắng ngả ấm). Độ sáng của nắng, trời, đất theo giờ nằm trong bảng `HOURS` của `sky.ts`. Đèn đêm có quầng sáng và vệt sáng dưới đất, điện thoại cũng có. Máy đuối thì bỏ dần: bóng góc khuất, rồi độ nét, rồi vầng sáng (`STEPS` trong `quality.ts`). Điện thoại và máy yếu không dùng tấm trung gian, chỉ chỉnh màu ngay lúc tô bằng đúng công thức đó, nên màu vẫn giống.
- **Mặt nước** (`client/src/g3d/water.ts`): ao, mương, sông dùng chung một vật liệu: gợn sóng lăn tăn, mép bờ nông thấy đáy, càng nhìn chếch càng soi rõ trời, nắng trăng lấp lánh; mưa thì sóng mạnh hơn. Máy khỏe (mức hiệu ứng 2) soi cả nhà cửa, cây, người, đèn quanh bờ: vẽ thêm cảnh lộn ngược ở nửa độ nét, hai khung hình một lần, chỉ khi có ao trong tầm nhìn (`Mirror`). Máy yếu và điện thoại chỉ soi màu trời. Nước ruộng đục hơn và không soi nhà cửa. Mọi ao phải cao bằng nhau (`WATER_Y`) vì dùng chung một tấm soi.
- **Thảm cỏ** (`client/src/g3d/grass.ts`): khóm cỏ thật mọc đúng chỗ nền vẽ màu cỏ (đọc màu từ bản nền thu nhỏ nên liền màu với nền), lẫn ít hoa dại; tránh ao, ruộng, sân, nhà và ô đất đã xới (`bareCells`). Cỏ ngả theo gió, rạp ra hai bên khi người chơi bước qua, ướt mưa thì sẫm. Chỉ gieo quanh người chơi: 17 ô ở máy khỏe, 9 ô và thưa hơn ở điện thoại.
- **Gió** (`client/src/g3d/air.ts`): từng cơn gió lướt qua làng, trời dông thì mạnh hơn, trong nhà thì lặng; lá cây, tàu cau, lá chuối, lúa, cỏ cùng đọc một cơn gió. Độ đung đưa ghi ở thuộc tính `sway` của từng đỉnh (gốc 0, ngọn 1): mái tranh, đống rơm không có nên đứng yên. Lá cho nắng xuyên qua khi nhìn ngược sáng; lá nhìn gần bầu tròn, ở xa là hình thoi. Máy đặt "giảm chuyển động" thì gió nhẹ hẳn.
- **Bò, trâu** (`client/src/g3d/cattle.ts`): kiểu dễ thương, đầu to mình tròn chân ngắn, mõm ngắn rộng, mắt to có đốm sáng; bò vàng nâu đốm kem, sừng ngắn cong lên, đeo chuông; trâu xám đá, sừng lưỡi liềm toả ngang rồi vòng ra sau. Cùng vật liệu hoạt hình với người. Mỗi con một bộ xương (`J`: mình, cổ, đầu, 4 chân, đuôi 2 khúc, tai, mắt, sừng): bước chân, cúi gặm cỏ, ăn máng, vẫy đuôi, phẩy tai, chớp mắt. `age(0..1)`: bê nghé đầu to hơn, sừng mới nhú. Màu sửa ở bảng `LOOK`.
- **Lợn, chó, mèo** (`critters.ts`), **gà, vịt, con non** (`fowl.ts`): cùng khuôn dễ thương với bò trâu. Đồ nghề chung ở `rig.ts` (gắn xương, mắt, tai, miệng, ba bản gần/xa/đổ bóng, lớp `LiveRig`); `beasts.ts` chọn đúng khuôn theo tên loài. Lợn ủi đất, nằm; chó ngồi, vẫy đuôi; mèo ngồi, nằm thu lu; gà gật gù, mổ thóc, vỗ cánh, nằm ổ; vịt lạch bạch, bơi. Con ở xa ba khung mới cử động một lần, con khuất thì không tính. Màu ở bảng `LOOK`, thói quen lúc rảnh ở `HABIT`.
- **Bề mặt** (`client/src/g3d/surface.ts`): vân tính ngay trên máy, không có tệp ảnh nào. Mười hai loại: gỗ (thớ dọc, tấm rộng ghép ván), tre (mắt, đốt), ngói (từng viên một màu, rêu), tường vôi (loang lổ, ố chân, vệt mưa), đá gạch, vách đất, vải, rơm, sắt tôn (gỉ, bắt sáng), sành sứ (men), vỏ cây, trơn. Đồ đứng yên dùng chung một vật liệu: màu và loại ghi ở từng đỉnh lúc gộp khối (`dress`), nên cả ngôi nhà chỉ vẽ một, hai lượt. Loại đoán theo màu (`KNOWN`, `kindOf`); đoán sai thì ghi rõ `mat(màu, { kind: "vai" })`.
- **Mặt đất, sàn** (`groundMat`): cát sỏi, thớ gạch hiện khi nhìn gần; mưa thì đất và sân gạch đọng vũng soi trời, mái và tường sẫm bóng, tạnh thì khô dần. Sàn trong nhà hơi bóng. Áo quần có sợi dệt, nếp nhàu (thuộc tính `weave` trong `body.ts`).
- Máy yếu (LITE): giữ vân lớn, bỏ sớ mảnh và mặt nổi.
- **Nắng và bóng:** một nguồn nắng có đổ bóng viền mềm, đi theo người chơi và nhô về phía đang nhìn, nhạt dần ở rìa. Mặt đất là hình vẽ sẵn trải phẳng (`client/src/ground.ts`): cỏ có mảng sáng tối, đường đất mép mờ, sân gạch, nền gạch trong nhà.
- Đi bộ / chạy, đổi được 6 nhân vật. Cây, cổng, sạp nằm giữa camera và nhân vật thì mờ đi; cây đang đứng chặt mà tán trùm lên đầu thì chỉ mờ một nửa. Trong nhà, bức tường phía camera tự ẩn.
- **Động tác** tính trực tiếp trên khớp vai, hông, thân (không còn khung hình vẽ sẵn): đi, chạy (giữ Shift, người đổ về trước, sải dài hơn), và các động tác dưới đây.
- **Động tác làm vườn**: trong lúc diễn thì nhân vật đứng yên, dụng cụ nằm trong bàn tay.

  | Việc | Động tác | Thời gian | Lúc có tác dụng |
  |---|---|---|---|
  | Xới đất (cuốc) | giơ cuốc quá đầu, ngả người ra sau, rồi cúi người bổ xuống ô trước mặt | 0,52 giây | 60% |
  | Chặt (rìu) | giơ rìu quá đầu rồi bổ ngang ra trước | 0,52 giây | 60% |
  | Phát cỏ (liềm) | cúi người, đưa liềm ra sau rồi phát ngang ra trước | 0,38 giây | 56% |
  | Tưới (bình tưới) | đưa bình ra trước, nghiêng cho nước chảy rồi dựng lại | 0,62 giây | 32% |

- **Giữ Space để làm liên tục**: xong nhát này tự làm nhát sau. Hết việc ở chỗ đang đứng (cây đã đổ, cỏ đã phát, đất đã xới) thì tự dừng, không hiện chữ báo; chỉ báo khi mệt, hết nước, dụng cụ đang ở lò rèn. Đi sang chỗ khác, quay hướng khác hoặc đổi dụng cụ mà vẫn giữ phím thì làm tiếp ở chỗ mới. Khi giữ phím: cuốc không lấp lại ô vừa xới, bình tưới không tưới lại ô còn ướt (muốn lấp đất hay tưới lại thì bấm từng lần).
- **Câu cá** (cần câu, phím 5): câu ở ao trong vườn (đất vừa, đất rộng), ao sen trước đình làng, mương ngoài đồng ruộng, sông ở xóm Bến Sông, **Hồ Trăng** và **Bãi biển**; không câu ở giếng, chum. Mỗi vùng nước có loài cá riêng (xem bảng cá ở dưới). Đứng gần bờ, quay mặt ra nước, **giữ Space để lấy lực**: nhân vật giơ cần qua vai đứng yên, trên đầu hiện thanh lực chạy từ 0 lên đầy trong 0,9 giây rồi tụt lại (lặp lại, phải thả đúng lúc); mặt nước hiện vòng đánh dấu chỗ phao sẽ rơi: trắng là nước nông sát bờ, vàng dần khi ra chỗ sâu, đỏ có dấu X là rơi trên bờ. **Thả Space để quăng**: lực 0 rơi cách 40px, lực đầy rơi xa 170px (mỗi mức cần thêm 15px, kim cương 230px). Lực nhẹ quá phao rơi trên bờ ("Quăng nhẹ quá"), mạnh quá văng sang bờ bên kia ("Quăng mạnh quá"); trượt thì phao nảy trên cỏ rồi tự thu, không tốn sức. Phao rơi càng ra giữa ao (sâu nhất ở giữa) càng dễ gặp cá to (may thêm tới 2 phần); quăng hết lực (thanh từ 95% trở lên, có vạch đánh dấu) mà vẫn xuống nước thì hiện "Quăng hết lực!" và may thêm 1 phần (cần thường: cá chép 8% lên 17%, cá lóc 2% lên 7%). Ao nhỏ quăng hết lực có thể vượt qua chỗ sâu nhất, nên phải canh. Quăng xuống nước thì phao đỏ trắng bay vòng cung (quăng mạnh bay cao hơn) xuống nước, dây câu võng từ ngọn cần tới phao, mặt nước loang sóng. Phao xuống nước được 5 giây thì **bóng cá** hiện ra (mờ dần lên) ở chỗ ngẫu nhiên trong ao cách phao một quãng, thong thả bơi lại gần (mất khoảng 1,15 giây) rồi **lượn vòng quanh mồi** chậm rãi (vòng dẹt theo phối cảnh, lúc nhanh lúc chậm, đầu quay theo hướng bơi). Bóng cá có thân, hai vây ngực chèo và **đuôi vẫy** (bơi nhanh vẫy nhanh, thân uốn theo nhịp đuôi). Bóng to nhỏ theo loài cá sẽ cắn (cá rô nhỏ nhất, cá lóc to nhất), nên nhìn bóng là đoán được cá gì. Cá **nhấp mồi** 1–4 lần ngẫu nhiên, **từ từ**: chậm lại, quay đầu vào mồi, rướn dần tới chạm phao rồi lùi ra lượn tiếp (mỗi lần nhấp 0,75 giây), phao nhún dần xuống rồi nổi lên, gợn sóng nhỏ. Sau lần nhấp cuối cá mới **cắn thật**: cá cũng chậm lại, quay đầu, rướn dần vào mồi y như lúc nhấp (nên nhìn dáng bơi không phân biệt được), chạm mồi thì phao bị kéo chìm hẳn xuống nước, cá ngậm mồi giãy tại chỗ, dây căng thẳng, nước bắn mạnh, sóng loang hai vòng, màn hình rung nhẹ, bọt nổi lên liên tục; phải bấm Space kịp lúc thì cá **dính câu**.
- **Thanh dụng cụ** (`client/src/hotbar.ts`, lưu ở `langpho.thanh.v1`): 8 ô người chơi tự xếp, phím **1 tới 8**. Mặc định là 5 dụng cụ và túi hạt chung. Bỏ được cả dụng cụ khỏi thanh; món bỏ đi vẫn nằm trong kho. Ô trống chỉ hiện khi mở kho đồ.
  - **Xếp:** mở kho đồ rồi kéo món thả vào ô, kéo giữa hai ô để đổi chỗ, kéo ra ngoài thanh để bỏ. Cách khác: chọn món rồi bấm số của ô, hoặc bấm nút "Đưa lên thanh dụng cụ" / "Bỏ khỏi thanh".
  - **Tay không:** bấm lại đúng phím của món đang cầm thì cất món đó, hai tay để trống; bấm phím bất kì để cầm lại. Túi hạt chung thì bấm lại đổi lần lượt từng loại, qua loại cuối thì cất. Tay không vẫn hái được cây chín, nhổ cây héo. Trạng thái được nhớ khi tải lại trang.
  - **Dùng:** dụng cụ và hạt giống thì cầm lên tay; cà chua, dưa hấu, su hào thì ăn sống luôn; cá, nông sản khác và vật liệu thì hiện số lượng và nhắc dùng vào việc gì.
- **Kho đồ** (`client/src/inventory.ts`): bấm **I** hoặc nút Kho đồ ở cuối thanh dụng cụ để mở; bấm I, Esc hoặc nút Đóng để đóng. Trong lúc mở nhân vật đứng yên, Space không dùng dụng cụ. Món đang có trên thanh thì góc ô ghi số phím.
  - Lưới ô đồ trên giấy dó: đủ năm dụng cụ (viền theo mức), các gói hạt giống, nông sản, cá, vật liệu (cỏ, củi, gỗ). Món nào hết thì không hiện (trừ dụng cụ). Ô có số lượng ở góc; món đang cầm có nhãn "Đang cầm"; dụng cụ đang ở lò rèn hiện mờ.
  - Nút lọc theo loại: Tất cả, Dụng cụ, Hạt giống, Nông sản, Cá, Vật liệu, kèm số món mỗi loại.
  - Bấm một ô để xem chi tiết bên phải: tên, loại, số lượng, tác dụng (dụng cụ, có cả nước còn trong bình), mùa trồng và số ngày chín (hạt giống), giá và nơi bán, bán hết được bao nhiêu.
  - Dụng cụ có nút "Cầm lên tay", hạt giống có nút "Cầm túi hạt này" (như bấm số của ô trên thanh dụng cụ).
  - Dòng dưới cùng: tiền đang có, tổng số gói hạt, và tổng tiền nếu bán hết đồ bán được.
- **Ngày đêm** (`client/src/g3d/sky.ts`): bầu trời, màu nắng, hướng bóng đổi theo giờ game: bình minh khoảng 5 giờ, hoàng hôn khoảng 18 giờ, đêm có trăng sao. Tối trời thì cửa sổ, lồng đèn, đèn hiên và cột đèn đường sáng lên; trong nhà đổi sang ánh đèn vàng, cảnh ngoài cửa tối theo.
- **Thời tiết** (`shared/weather.ts`): mỗi ngày 4 buổi, mỗi buổi một kiểu trời bốc theo mùa: trời quang, nhiều mây, mưa phùn, mưa rào, mưa dông, sương mù (xuân mưa phùn, hạ mưa rào và dông, thu trong, đông âm u). Tính thẳng từ đồng hồ nên ai cũng thấy cùng một trời. Mưa tưới mọi ô đã xới, kể cả lúc vắng mặt. Đồng hồ có biểu tượng thời tiết; bảng tua (phím T) có nút tới trưa, hoàng hôn, đêm và nút chọn trời để thử.
- **Đóng gói để gửi** (`client/dong-goi.mjs`): chạy `node dong-goi.mjs` trong `client/` thì cả game gói thành một tệp `client/dist/index.html` mở được ở bất cứ đâu, không cần máy chủ. Bản lên link dùng đúng tệp này. Tiến độ chơi lưu trong trình duyệt của từng máy; máy nào không cho lưu thì vẫn chơi được nhưng đóng trang là mất.
- **Trang web trên GitHub Pages:** `dong-goi.mjs` chép thêm một bản ra `index.html` ở thư mục gốc, GitHub Pages (nhánh `main`, thư mục gốc) lấy tệp này làm trang chơi. Mỗi lần sửa game phải đóng gói lại rồi mới đưa lên thì trang mới đổi. Tệp `.nojekyll` để GitHub giữ nguyên tệp, đừng xoá.
- **Chơi bằng điện thoại, máy tính bảng** (`client/src/touch.ts`, phần `body.touch` trong `client/index.html`): tự bật khi máy dùng cảm ứng hoặc vừa có ngón tay chạm vào, bấm phím đi lại thì tắt. Bên trái là cần đi lại (chạm ở đâu cần nằm ở đó, đẩy quá nửa là chạy); bên phải là nút tròn to mang hình món đang cầm (bấm, giữ như phím Space; đang chạy xe thì là còi), nút hình xe khi đã có xe, và các nút việc làm được ở chỗ đang đứng (cùng danh sách với gợi ý phím). Vuốt cảnh để xoay, chụm hai ngón để nhìn gần, xa (trong nhà vẫn cố định). Bày đồ: chọn món thì món hiện sẵn, kéo một ngón để dời, bấm "Đặt xuống" mới đặt và trả tiền. Mở bảng thì các nút chơi cất đi. Câu chỉ dẫn nhắc tới phím được đổi lời qua hàm `phone()`: viết câu mới có tên phím thì thêm vào bảng `SWAP`. Việc nào chỉ có phím mới làm được thì phải có nút cho cảm ứng. Thêm `?cham` vào địa chỉ để xem thử trên máy tính.
  - **Cần điều khiển**: đẩy nhẹ thì đi chậm, đẩy quá nửa thì chạy; ngón tay trôi ra ngoài thì cần chạy theo. Đi ngang, đi lùi thì góc nhìn đứng yên, chỉ đi chếch về phía trước góc nhìn mới xoay theo.
  - **Chạm để đi** (`client/src/tapgo.ts`, chỉ khi chơi bằng ngón tay): chạm vào đâu thì nhân vật tự tìm đường tới đó, có vòng vàng dưới đất; xa thì chạy. Chạm quầy hàng, cửa thì tới đúng chỗ bấm được. Chạm một ô vườn thì tới đứng cạnh và quay mặt vào, chạm lần nữa đúng ô trước mặt thì dùng món đang cầm. Gạt cần, mở bảng hoặc bị vướng thì dừng.
  - **Màn hình điện thoại**: mọi thứ gom vào một hàng mỏng trên cùng (ảnh nhân vật, toàn màn hình, dịch chuyển, điện thoại | giờ, tiền, năm chỉ số bằng hình); góc nhìn ngoài trời gần hơn (5,3 ô, máy tính 7 ô). Khoảng cách tự chụm hoặc lăn chuột được giữ khi sang khu khác, mất khi tải lại trang.
- **Nếp sống dân làng** (`shared/routine.ts`, `client/src/folk.ts`): mỗi người có giờ riêng, sáng ra khoảng 5 tới 6 giờ rưỡi, tối về khoảng 18 giờ rưỡi tới 20 giờ; học trò và thầy cô tan học khoảng 17 giờ. Họ đi bộ về đúng cổng nhà mình, nhà ở khu khác thì ra lối dẫn về phía đó, tránh vật cản, nhường đường cho người chơi. Người trông quầy mua bán (cô Lan, thợ rèn, ba quầy chợ, quầy vé) trực cả đêm. Trời mưa thì che ô, ai đội nón rộng vành thì mặc áo mưa; đứng dưới mái thì không cần.
  - **Việc trong ngày** (`shared/life.ts`): dân làng không đứng một chỗ mà tự bốc việc theo vai và theo giờ. Chủ nhà quét sân, tưới cây, cắt cỏ, cuốc đất, kéo nước giếng, rải thóc cho gà; nông dân làm ruộng; thợ làng nghề làm hàng, nghỉ tay; khách đi xem hàng, ngồi ghế, đứng nói chuyện với nhau, mua xong xách giỏ; trẻ con chạy chơi. Người trông quầy ở nguyên chỗ (người chơi cần tìm là có), chỉ lau quầy, phe phẩy quạt, rao hàng.
  - Hai người không giành một chỗ; trời mưa thì thôi việc ngoài trời; đi ngược chiều thì lách nhau. Đang đi mà người chơi gọi thì dừng lại nói chuyện.
  - **Gia đình** (`shared/family.ts`): 149 người ban ngày đứng ở chợ, trường, ruộng, phố quán, bến xe... thì 131 người là người nhà của 30 chủ nhà (vợ chồng, bố mẹ, con, em), mỗi nhà 4 tới 7 người, không ai trùng tên. 18 người còn lại là khách nơi khác ban ngày tới làng, và ông từ ở chùa. Hết giờ ngoài đường thì người đó có mặt trong nhà mình, cùng một mã nên độ thân dùng chung. Cả nhà ăn cơm quanh mâm, tối vợ chồng một giường, ông bà một giường, trẻ con nằm giữa (`bedsFor` trong `shared/life.ts`); nhà đông thì kê thêm giường, bàn, ghế (`homeDecor` trong `shared/interior.ts`). Người trực quầy cả đêm (10 người) thì không về nhà. Sáu nhà ở xóm mở thêm đi theo gia đình: người chơi mua mất lô thì cả nhà dọn sang lô khác. Dân số tăng thì các nhà thêm vào mới chỉ có chủ nhà.
  - **Đứng yên, ngồi yên không bị đơ** (`client/src/g3d/idle.ts`, ghép vào xương ở `person.ts`): lúc nào cũng thở, đứng thì đổi chân trụ; rảnh một lát thì làm một trong 16 động tác (ngó quanh, lắc lư, vươn vai, gãi đầu, chống nạnh, phủi áo, nhún chân, xoa tay, di mũi chân, ngáp, đấm lưng, đung đưa chân, chống cằm, nhịp chân, vỗ đùi, bóp vai). Ngồi thì hai tay đặt lên đùi, lên gối, mép ghế hoặc lên bàn học, chừng 4 tới 9 giây đổi chỗ một lần, ngón tay nhúc nhích; ghế nào có bàn sát người thì khai `desk` trong `shared/interact.ts`. Đi, làm việc, ăn, nói chuyện là thôi ngay. Cầm dụng cụ, che ô, chống gậy thì chỉ dùng tay còn rảnh.
  - **Nằm chung giường** (`bedRow` trong `shared/life.ts`): giường tre nằm vừa 3 người. Có người nằm rồi thì người chơi nằm mép ngoài, người kia xích ra, đứng dậy thì họ về chỗ cũ. Giường đủ 3 người thì sang giường còn chỗ gần nhất trong nhà. Giường bệnh, võng chỉ nằm một người, có người rồi thì sang chiếc bên cạnh.
  - **Mỗi người một dáng** (`shared/looks.ts`): tính từ tên nên ở ngoài đường hay trong nhà vẫn là người đó. Bốn lứa tuổi (bé, trẻ, trung niên, già); cao thấp (người lớn 0,86 tới 1,15, trẻ con 0,62 tới 0,86 lần người mẫu); ốm, vừa, mập; 11 kiểu tóc, 6 loại mũ nón, 17 bộ quần áo đổi màu được, râu, kính, nếp nhăn, nốt ruồi, tàn nhang. Người già tóc bạc, lưng còng, đi chậm, một số chống gậy. Bác sĩ, y tá, công an giữ đồng phục.
    - **Nét mặt** (`FACES` trong `shared/looks.ts`): 7 dáng mặt, 7 kiểu mũi, 9 kiểu mắt, 10 kiểu chân mày, 12 kiểu miệng, chia theo tuổi và nam nữ (sún răng là trẻ con, người già; móm, mày chổi xể chỉ có ở người già). Dáng mặt nắn từ sọ chung (`SHAPES` trong `villager.ts`), mũi nặn khối (`noseField` trong `body.ts`), còn lại vẽ ở `face.ts`. Mái tóc dân làng vén lên một chút cho thấy chân mày. Nhân vật người chơi chưa chỉnh thì giữ mặt cũ.
    - **Người chơi tự chọn khuôn mặt** (`client/src/myface.ts`): bảng thông tin (phím P) → Ngoại hình → Chỉnh → Khuôn mặt. Chọn dáng mặt, chân mày, mắt, mũi, miệng và điểm nhấn (má hồng, tàn nhang, nốt ruồi), có Ngẫu nhiên, Quay lại, Mặt ban đầu. Chưa chỉnh thì giữ mặt người mẫu; chỉnh rồi thì đổi dáng vẻ nào cũng giữ khuôn mặt đó. Lưu ở `langpho.mat.v1`; ảnh ở đồng xu, bảng thông tin, căn cước đổi theo (`myShot`).
- **Cỡ bàn ghế**: bàn ghế ngoài trời, lớp học, cơ quan phóng theo bảng `BULK` trong `shared/world.ts` (mô hình, chỗ ngồi, chỗ bày món, vùng chặn chân cùng theo một số). Bàn ghế trong nhà nặn thẳng cỡ thật ở `client/src/g3d/furniture.ts`, vùng chiếm sàn ở `FURNITURE` trong `shared/interior.ts`. Người chân ngắn nên nới rộng và sâu là chính, mặt ghế không cao quá 0,45 ô (sập 0,55). Bát đĩa ở bàn trà đặt bằng `plateOn` để không lọt ra ngoài mép bàn.
    - Mô hình ráp từ các mảnh nặn chung (`client/src/g3d/body.ts`, `hair.ts`), rồi nắn ốm mập, nhuộm màu ở `client/src/g3d/villager.ts`. Các mảnh được nặn trước ở luồng riêng (`mold.worker.ts`) để vào khu mới không bị khựng. Nhớ tối đa 80 người (máy yếu 36), ai lâu không gặp thì bỏ.
  - Người một nhà đứng gần nhau thì nói chuyện nhà (`homeTalk`), gọi nhau theo vai.
  - **Chủ nhà ở trong nhà** lúc trưa (khoảng 11 tới 13 giờ rưỡi), buổi tối và khi mưa rào, giông: ngồi ăn cơm ở bàn (nhà có bàn), quét nhà, ngồi nghỉ, đêm thì ngủ. Trong và ngoài dùng chung một giờ giấc nên một người không bao giờ có mặt ở hai nơi. Đang ngủ thì không bắt chuyện được. Vào nhà thì bỏ nón.
  - Ai cũng chớp mắt, đưa mắt nhìn quanh. Gặp người chơi thì vẫy tay chào (người quen hay chào hơn), câu chào nhắc tới việc đang làm.
- **Độ nét tự chỉnh** (`client/src/quality.ts`): game đo khoảng cách giữa các khung hình. Chậm hơn khoảng 48 hình một giây thì tự vẽ bớt điểm ảnh. Điện thoại có 5 bậc: 2,5 / 2 / 1,6 / 1,3 / 1 điểm vẽ cho một điểm màn hình (bắt đầu ở 2); máy tính 6 bậc từ 2 xuống 0,9, bớt hiệu ứng trước rồi mới bớt nét. Ở bậc thấp nhất còn vẽ gần hơn và tính bóng thưa hơn. Mượt khoảng 5 giây thì nét lên một bậc; lên mà chậm thì lần sau chờ lâu hơn. Mỗi khung hình đều so cỡ hình với màn hình, lệch (đổi màn hình, phóng to trang, xoay điện thoại) thì khớp lại ngay. Máy tính có thêm bước làm sắc cạnh ở cuối hậu kỳ. Bậc đang dùng lưu ở `langpho.net.v3`. Vật chắn trước ống kính vẽ mờ một lớp, tô màu trơn cho nhẹ. Vân bề mặt đọc từ khối nhiễu tính sẵn.
- **Ba bản của một vật** (`client/src/g3d/lod.ts`): nhà, cổng, hàng rào, cây, đồ đạc, con vật và người đều có bản đẹp (vẽ khi cách ống kính dưới khoảng 15 ô; người 12 ô, con vật 11 ô; máy yếu thì gần hơn), bản ít khối cho lúc ở xa, và một khối thô chỉ để đổ bóng. Bản thô làm tự động lúc dựng mô hình, làm vật mới không phải vẽ thêm gì; cây thì dùng bản ít lá riêng. Đồ thấp, rào và bụi cỏ quanh khu gộp theo mảng 10 tới 12 ô rồi cũng đổi bản theo xa gần.
- **Vẽ nhẹ:** vật che mất nhân vật được làm mờ bằng cách chỉ tô một phần điểm con của khử răng cưa, không pha màu nhiều lớp; mặt đất rồi bầu trời vẽ sau cùng để chỗ bị che khỏi phải tính. Đo trên card Intel UHD ở 1920x1080, hai việc này giảm thời gian vẽ nhiều hơn hẳn việc bớt khối.
- **Lịch và mùa** (`shared/calendar.ts`): đồng hồ thế giới chạy liên tục, 4 mùa Xuân, Hạ, Thu, Đông, mỗi mùa 7 ngày. Chơi thử: 1 ngày game = 10 phút thật (bản online theo thiết kế: 2 giờ thật). Góc trên bên phải màn hình có đồng hồ: biểu tượng mùa (hoa đào, mặt trời, lá vàng, mây mưa phùn), mùa, ngày, giờ. Sang mùa mới hiện thông báo kèm các loại cây trồng được mùa đó.
- **Tua thời gian (thử nghiệm)** (`client/src/timeskip.ts`, `client/src/clock.ts`): bấm **T** hoặc bấm vào đồng hồ góc trên để mở bảng; bấm T, Esc hoặc nút Đóng để đóng. Bảng hiện giờ trong game và 6 nút: +1 giờ, +6 giờ, Sáng mai (tới 6 giờ sáng hôm sau), +1 ngày, +3 ngày, Sang mùa sau (tới 6 giờ sáng ngày 1 mùa sau); rê chuột lên nút thấy sẽ nhảy tới giờ nào. Tua là cả game cùng nhảy tới: đất khô, cây lớn (chỉ tính lúc đất còn ướt, nên tua nhiều ngày phải tưới lại mỗi ngày), cây trái mùa héo, lò rèn rèn xong, sức hồi, đồng hồ đổi mùa (có thông báo). Đang lấy lực hay đang câu thì tự thu cần trước khi tua. Đồng hồ game = giờ thật + phần đã tua; phần đã tua lưu trong trình duyệt và **không quay lại được** (quay lại thì cây vừa trồng, đồ đang rèn thành "ở tương lai"); dưới bảng ghi tổng thời gian đã tua. Bản online sẽ bỏ bảng này.
- **Thông tin nhân vật** (`client/src/profile.ts`): bấm **P** hoặc bấm vào đồng xu chân dung ở góc dưới trái. Có hình cả người, họ tên (sửa được, dùng chung với học bạ và giấy khen), sức, tiền, tiền chờ thu ở sạp, danh hiệu và số giấy khen, xe, chỗ bán ở chợ, mức từng dụng cụ và những người đã quen kèm độ thân. Kiểu nhân vật đã chọn được nhớ lại khi mở trang lần sau (`langpho.nguoi.v1`).
- **Chỉ số nhân vật** (`shared/needs.ts`, `client/src/needs.ts`; lưu ở `langpho.chiso.v1`): sức khỏe, no bụng, đủ nước, hạnh phúc, mỗi thứ 0 tới 100, càng đầy càng tốt. Bảng ở góc phải trên, dưới đồng hồ, gồm cả tiền và sức lực; dòng nào dưới 25 thì đỏ lên và đổi chữ thành Ốm, Đói, Khát, Buồn (sức lực dưới 15 là Mệt), kèm một lời nhắc.
  - **Chỉ giảm trong lúc đang chơi**, thoát game hay đang làm bài học thì đứng yên. No từ đầy tới cạn mất 2,5 ngày game (25 phút thật), nước 2 ngày, hạnh phúc 5 ngày. Chạy bộ khát nhanh hơn 1,6 lần; mỗi điểm sức bỏ ra bớt 0,12 no và 0,18 nước.
  - **Ăn uống:** mỗi món ở quán, quả hái, bữa cơm nấu cho một lượng no, nước, vui riêng, ghi rõ trên thực đơn và gợi ý bấm F. Uống nước giếng, nước chum không mất tiền (+40 nước).
  - **Sức khỏe:** cạn no hoặc cạn nước thì tụt dần, không xuống dưới 10, không chết. No và nước từ 40 trở lên thì tự khỏe lại; ngủ một đêm +25 (lúc không đói khát), trạm y tế +60.
  - **Hạnh phúc:** tăng khi tán gẫu, mời món, ăn ngon, câu được cá, hái nông sản, đá bóng, xem tivi, thắp hương, ngồi nghỉ, nằm võng, ngủ, nhận giấy khen, mua xe. Cùng một trò thì 2 giờ game sau mới vui thêm.
  - **Ảnh hưởng:** đói, khát, buồn thì sức tự hồi chậm lại (chậm nhất còn 1/4), vui từ 70 thì nhanh hơn 1,25 lần. Sức khỏe dưới 50 thì nghỉ ngơi chỉ hồi sức tới 50 cộng số sức khỏe; ăn uống vẫn thêm được.
  - **Tua thời gian** cũng làm đói, khát, buồn dần nhưng không xuống dưới 30.
- **Tên trên đầu** (`client/src/names.ts`): tên người chơi màu vàng, luôn hiện, đi theo đỉnh đầu lúc đứng, ngồi, nằm, chạy xe; chưa đặt tên thì ghi "Học trò làng Phố". Tên người làng màu trắng, chỉ hiện khi lại gần (nhiều nhất 5 người), đang nói thì nhường chỗ cho bong bóng lời. Đang trang trí nhà thì ẩn.
- **Dịch chuyển nhanh (thử nghiệm)** (`client/src/travel.ts`): bấm **G** hoặc nút "Dịch chuyển" dưới bản đồ nhỏ để mở bảng; bấm một nơi là tới ngay. Có 7 khu, 8 chỗ làm việc (lò rèn, mua hạt giống, bán nông sản, bán cá, sạp của bạn, bảng tin, trường học, quầy vé xe; tới nơi là đứng sẵn trước quầy, bấm F dùng luôn), 4 lớp học, vườn và trong nhà của 12 nhà. Nơi đang đứng được viền riêng. Đang câu cá thì tự thu cần, bảng khác đang mở thì tự đóng; lúc trang trí nhà thì nút ẩn đi. Thêm khu mới thì thêm một dòng vào `GROUPS`. Bản online sẽ bỏ nút này.
- **Hạt giống, trồng trọt, thu hoạch** (56 loại; `shared/crops.ts`, phần cây trồng trong `shared/farm.ts`, hình ở `client/src/g3d/produce.ts`):
  - Người chơi mới (và người chơi cũ khi cập nhật) được tặng 6 gói rau muống, 4 gói cải ngọt. Mua thêm ở sạp hạt giống trong chợ: rau củ đúng mùa mới bán, cây ăn quả bán quanh năm; có ba thẻ Rau, lúa / Củ quả / Trái cây, mua 1 hoặc 5 gói; bảng ghi rõ mùa trồng, mấy ngày chín, mỗi lần hái được bao nhiêu, giá bán, và cảnh báo khi mùa còn ít ngày quá, gieo không kịp chín.
  - **Túi hạt chung** trên thanh dụng cụ (mặc định ô 6, có số gói): bấm để cầm, bấm lại để đổi loại hạt (loại đúng mùa trước), qua loại cuối thì cất. Kéo riêng từng loại hạt lên thanh cũng được. Bấm ô dụng cụ là cất túi hạt.
  - **Gieo**: cầm hạt, đứng trước ô đất đã xới (khung xanh; đỏ là hạt trái mùa) bấm Space. Không tốn sức. Hết hạt loại đang cầm thì tự cất túi. Không gieo được lên đất chưa xới, ô đã có cây, hoặc hạt trái mùa.
  - **Lớn**: cây chỉ lớn trong lúc đất còn ướt; mỗi lần tưới đất ướt đúng một ngày game, nên mỗi ngày tưới một lần. Không tưới thì cây đứng im, không chết. Cây lớn qua 5 dáng: hạt mới gieo, mầm, cây non, cây lớn, chín. Cây vẫn lớn khi người chơi ở chỗ khác hay tắt game (nếu đất còn ướt).
  - **Héo**: sang mùa không thuộc mùa của cây thì cây héo (kể cả cây đang chín); bấm Space để nhổ cây héo.
  - **Cây ăn quả** (24 loại): trồng trên ô đất xới như cây khác, mùa nào cũng trồng được. Tưới tới khi cây lớn thì thôi, sau đó tới mùa tự ra quả, hái xong cây còn nguyên và ra lứa mới. Trái mùa thì nghỉ, không héo. Muốn bỏ thì dùng rìu đốn (6 nhát cỡ thường, được 2 củi); cuốc không phá được.
  - **Lúa** trồng trên cạn như các cây khác (gieo trên đất xới, tưới mỗi ngày), không cần ruộng nước. Lớn lên thành khóm lá mảnh, trổ đòng bông xanh, chín thì cả khóm vàng óng, bông trĩu hạt gục xuống; cầm liềm gặt được cả vùng liềm một lần. Gặt xong thành gạo, tính theo kg.
  - **Thu hoạch**: cây chín có khung vàng; đứng trước bấm Space, cầm gì cũng hái được (trừ cần câu); cầm liềm thì gặt cả vùng liềm. Nông sản bật ra bay vào người như các vật phẩm khác. Cây ăn nhiều lứa (rau muống, cà chua) hái xong vẫn giữ cây, ra lứa mới sau vài ngày tưới; cây khác hái xong thì ô đất trống lại (vẫn là đất đã xới).
  - Đứng trước một cây thì trên cây hiện chữ nhỏ: còn mấy ngày tưới nữa thì chín, đất khô cần tưới, chín rồi, hay héo rồi.
  - Cuốc không lấp ô đang có cây ("Đang có cây, cuốc vào là hỏng cây").
  - Nông sản xem trong kho đồ. Bán ở chú Ba thương lái trong chợ: bán từng loại hoặc bán hết, giá cố định. Chú Ba cũng bán ra rau, củ quả, trái cây, gạo, trứng (thẻ riêng, mua 1 hoặc 5).

  Giá theo bảng giá người chơi đưa: **Mua vào** là chợ trả cho người chơi, **Bán ra** là người chơi mua của chợ. Giá hạt giống và số kg mỗi lứa do game tự cân.

  **Rau, củ quả, lúa, dưa hấu** (chết khi trái mùa):

  | Cây | Mùa | Chín sau (ngày tưới) | Ra lứa mới | Gói giống | Mỗi lứa | Mua vào (1 kg) | Bán ra (1 kg) |
  |---|---|---|---|---|---|---|---|
  | Lúa (ra gạo) | Xuân, Hạ, Thu | 5 | – | 40.000đ | 4 kg | 30.000đ | 37.500đ |
  | Rau muống | Xuân, Hạ | 2 | sau 1 ngày | 20.000đ | 2 kg | 12.000đ | 15.000đ |
  | Rau cải xanh | Xuân, Thu, Đông | 3 | – | 25.000đ | 5 kg | 16.000đ | 20.000đ |
  | Cải ngọt | Xuân, Thu, Đông | 3 | – | 25.000đ | 4 kg | 20.000đ | 25.000đ |
  | Cải thảo | Thu, Đông | 5 | – | 35.000đ | 8 kg | 16.000đ | 20.000đ |
  | Bắp cải | Thu, Đông | 6 | – | 40.000đ | 10 kg | 16.000đ | 20.000đ |
  | Rau mồng tơi | Xuân, Hạ | 3 | sau 1 ngày | 25.000đ | 2 kg | 12.000đ | 15.000đ |
  | Rau dền | Xuân, Hạ | 3 | – | 20.000đ | 6 kg | 12.000đ | 15.000đ |
  | Rau ngót | Xuân, Hạ, Thu | 4 | sau 2 ngày | 45.000đ | 3 kg | 20.000đ | 25.000đ |
  | Xà lách | Xuân, Thu, Đông | 3 | – | 30.000đ | 4 kg | 24.000đ | 30.000đ |
  | Rau cần | Đông, Xuân | 4 | – | 30.000đ | 5 kg | 20.000đ | 25.000đ |
  | Cà chua | Xuân, Hạ | 5 | sau 2 ngày | 60.000đ | 5 kg | 16.000đ | 20.000đ |
  | Dưa chuột | Xuân, Hạ | 4 | sau 2 ngày | 50.000đ | 4 kg | 16.000đ | 20.000đ |
  | Cà rốt | Xuân, Thu, Đông | 5 | – | 30.000đ | 9 kg | 12.000đ | 15.000đ |
  | Khoai tây | Thu, Đông | 5 | – | 35.000đ | 8 kg | 16.000đ | 20.000đ |
  | Khoai lang | Xuân, Hạ, Thu | 5 | – | 35.000đ | 8 kg | 16.000đ | 20.000đ |
  | Khoai môn | Hạ, Thu | 6 | – | 45.000đ | 7 kg | 24.000đ | 30.000đ |
  | Bí đỏ | Thu, Đông | 6 | – | 60.000đ | 18 kg | 12.000đ | 15.000đ |
  | Bí xanh | Xuân, Hạ | 6 | – | 60.000đ | 18 kg | 12.000đ | 15.000đ |
  | Mướp | Hạ, Thu | 5 | sau 2 ngày | 55.000đ | 4 kg | 16.000đ | 20.000đ |
  | Su hào | Đông | 4 | – | 30.000đ | 8 kg | 12.000đ | 15.000đ |
  | Súp lơ | Thu, Đông | 6 | – | 45.000đ | 7 kg | 24.000đ | 30.000đ |
  | Củ cải trắng | Thu, Đông | 4 | – | 28.000đ | 8 kg | 12.000đ | 15.000đ |
  | Hành tây | Đông, Xuân | 5 | – | 35.000đ | 8 kg | 16.000đ | 20.000đ |
  | Hành lá | quanh năm | 3 | sau 2 ngày | 30.000đ | 2 kg | 24.000đ | 30.000đ |
  | Tỏi | Thu, Đông | 6 | – | 50.000đ | 4 kg | 40.000đ | 50.000đ |
  | Gừng | Xuân, Hạ | 6 | – | 55.000đ | 6 kg | 32.000đ | 40.000đ |
  | Ớt | Xuân, Hạ, Thu | 5 | sau 3 ngày | 60.000đ | 2 kg | 40.000đ | 50.000đ |
  | Đậu cô ve | Xuân, Thu | 4 | sau 2 ngày | 45.000đ | 4 kg | 24.000đ | 30.000đ |
  | Đậu bắp | Hạ, Thu | 4 | sau 2 ngày | 45.000đ | 3 kg | 20.000đ | 25.000đ |
  | Ngô ngọt | Hạ, Thu | 4 | – | 40.000đ | 9 kg | 16.000đ | 20.000đ |
  | Dưa hấu | Hạ | 6 | – | 90.000đ | 24 kg | 12.000đ | 15.000đ |

  **Cây ăn quả** (trồng một lần, hái nhiều năm):

  | Cây | Mùa ra quả | Lứa đầu sau (ngày) | Ra lứa mới | Cây giống | Mỗi lứa | Mua vào (1 kg) | Bán ra (1 kg) |
  |---|---|---|---|---|---|---|---|
  | Chuối | quanh năm | 7 | sau 3 ngày | 250.000đ | 6 kg | 12.000đ | 15.000đ |
  | Cam | Thu, Đông | 9 | sau 3 ngày | 450.000đ | 8 kg | 16.000đ | 20.000đ |
  | Quýt | Đông, Xuân | 9 | sau 3 ngày | 500.000đ | 7 kg | 20.000đ | 25.000đ |
  | Táo | Thu, Đông | 10 | sau 3 ngày | 650.000đ | 5 kg | 32.000đ | 40.000đ |
  | Lê | Hạ, Thu | 10 | sau 3 ngày | 650.000đ | 5 kg | 32.000đ | 40.000đ |
  | Xoài | Xuân, Hạ | 9 | sau 3 ngày | 600.000đ | 6 kg | 24.000đ | 30.000đ |
  | Ổi | Hạ, Thu, Đông | 7 | sau 3 ngày | 400.000đ | 6 kg | 16.000đ | 20.000đ |
  | Đu đủ | quanh năm | 6 | sau 3 ngày | 300.000đ | 7 kg | 12.000đ | 15.000đ |
  | Thanh long | Hạ, Thu | 8 | sau 3 ngày | 450.000đ | 8 kg | 16.000đ | 20.000đ |
  | Dứa | Xuân, Hạ | 8 | sau 4 ngày | 250.000đ | 12 kg | 12.000đ | 15.000đ |
  | Bưởi | Thu, Đông | 10 | sau 3 ngày | 550.000đ | 7 kg | 20.000đ | 25.000đ |
  | Nho | Hạ, Thu | 9 | sau 3 ngày | 900.000đ | 3 kg | 64.000đ | 80.000đ |
  | Dâu tây | Đông, Xuân | 6 | sau 2 ngày | 400.000đ | 1 kg | 80.000đ | 100.000đ |
  | Bơ | Hạ, Thu | 10 | sau 3 ngày | 700.000đ | 4 kg | 40.000đ | 50.000đ |
  | Mít | Xuân, Hạ | 10 | sau 3 ngày | 600.000đ | 8 kg | 20.000đ | 25.000đ |
  | Sầu riêng | Hạ, Thu | 12 | sau 3 ngày | 1.300.000đ | 3 kg | 96.000đ | 120.000đ |
  | Chôm chôm | Hạ, Thu | 10 | sau 3 ngày | 600.000đ | 6 kg | 24.000đ | 30.000đ |
  | Vải | Hạ | 10 | sau 2 ngày | 500.000đ | 10 kg | 24.000đ | 30.000đ |
  | Nhãn | Hạ, Thu | 10 | sau 3 ngày | 600.000đ | 6 kg | 24.000đ | 30.000đ |
  | Măng cụt | Hạ | 12 | sau 3 ngày | 700.000đ | 10 kg | 48.000đ | 60.000đ |
  | Mận | Xuân, Hạ | 8 | sau 3 ngày | 500.000đ | 6 kg | 24.000đ | 30.000đ |
  | Cóc | Thu, Đông | 8 | sau 3 ngày | 350.000đ | 9 kg | 12.000đ | 15.000đ |
  | Chanh | quanh năm | 7 | sau 3 ngày | 350.000đ | 5 kg | 16.000đ | 20.000đ |
  | Dừa tươi | quanh năm | 10 | sau 3 ngày | 450.000đ | 7 kg | 12.000đ | 15.000đ |
- **Giằng co** (cá dính câu, luật ở `shared/fight.ts`, hình ở `client/src/g3d/work3d.ts`): **giữ Space để kéo cá lại gần, thả ra cho dây chùng bớt**. Trên đầu có hai thanh: thanh dày là dây căng tới đâu (vạch đỏ cuối thanh là sắp đứt), thanh mảnh màu xanh là đã kéo được bao nhiêu. Cá sắp vùng chạy thì quẫy mạnh, hiện "Cá sắp vùng!"; lúc cá vùng mà vẫn kéo thì dây căng vọt lên, đứt. Không kéo khoảng 2,4 giây lúc dây chùng thì cá nhả câu. Đang giằng co thì đứng yên tại chỗ. Trên điện thoại giữ nút tròn to.
  - **Cá càng to, càng hiếm càng khó:** mỗi loài có độ khó từ 0 tới 1 (cộng thêm khi con cá to so với loài), quyết định quãng kéo dài hay ngắn, vùng nhiều hay ít, khoẻ hay yếu. Cá nhỏ (dưới khoảng 0,3) giữ suốt cũng lên. Cá hiếm chỉ có ở chỗ nước sâu, thời gian kịp giật cũng ngắn hơn.
  - **Cần câu:** mỗi mức bớt 10,5% sức cá, kéo nhanh hơn 8%, và dễ gặp cá to hơn.
  - Cỡ cá: số kg ngẫu nhiên trong khoảng của loài, cá to được trả thêm tới 90% giá. Bóng cá dưới nước loài nào cũng một dáng, chỉ khác to nhỏ, để kéo lên mới biết là cá gì (`client/src/g3d/fishshade.ts`: viền mờ, cả thân uốn lượn theo nhịp bơi).

  Tỉ lệ kéo được, chạy thử bằng máy với người chơi khá (người mới):

  | Cá | Cần Thường | Bạc | Kim cương |
  |---|---|---|---|
  | Rô, diếc, trê, bống, đối, nục… | 100% (100%) | 100% | 100% |
  | Lăng | 100% (79%) | 100% | 100% |
  | Chình | 90% (53%) | 100% | 100% |
  | Đuối | 89% (40%) | 100% (89%) | 100% |
  | Chép vàng | 79% (0%) | 100% (79%) | 100% |
  | Ngừ đại dương | 57% (0%) | 97% (65%) | 100% |
  | Trắm đen | 44% (0%) | 92% (50%) | 100% |
  | Cá cờ | 0% (0%) | 82% (1%) | 100% (94%) |

- **24 loài cá** (`shared/fish.ts`), xếp theo vùng nước; tỉ lệ gặp khi quăng ra chỗ sâu bằng cần Thường:

  | Vùng | Chỗ nào cũng có | Chỉ ở chỗ sâu |
  |---|---|---|
  | Ao làng, ao nhà, mương | rô 32%, diếc 27%, trê 19%, chép 15%, lóc 6% | |
  | Sông | rô 21%, diếc 18%, mè 16%, bống 14%, trê 13%, chép 10%, lóc 4% | lăng 4% |
  | Hồ Trăng | rô phi 21%, diếc 19%, mè 16%, thác lác 12%, chép 10%, trắm cỏ 9%, lóc 4% | lăng 4%, chình 3%, chép vàng 1%, trắm đen 0,6% |
  | Biển | đối 21%, nục 21%, bạc má 17%, chim 14%, hồng 10% | mú 7%, thu 4%, đuối 3%, ngừ 1,4%, cờ 0,7% |

  Thu nhập ước tính của người câu khá, mỗi phút: ao 0,5 triệu, sông 0,55 triệu, hồ 0,7 triệu, biển 0,9 triệu với cần Thường; với cần Kim cương là 0,75 / 0,9 / 1,45 / 2,15 triệu.
- **Sổ câu cá** (`client/src/fishbook.ts`): phím **L** hoặc nút trong kho đồ. Xếp theo bốn vùng nước, tự lật tới vùng đang đứng gần. Loài chưa câu được chỉ thấy bóng và độ khó (1 tới 5 sao); loài đã câu có tên, số con, con nặng nhất, giá bán. Câu được loài mới hay phá kỷ lục thì có thông báo.
- Giật sai lúc: cá quay đầu lao đi mất, phải quăng lại: giật lúc cá đang nhấp, hoặc lúc cá đang rướn vào nhưng phao chưa chìm, thì "Cá mới nhấp mồi thôi, giật hụt rồi" (bị lừa); giật trước khi có bóng cá thì "Giật sớm quá, chưa có cá nào"; bóng cá đã tới mà chưa cắn thì "Giật sớm quá, cá sợ bỏ đi rồi"; chậm tay thì "Chậm tay rồi, cá ăn mất mồi". Không còn dấu "!" trên đầu, vì nó sẽ lộ ngay đâu là lần cắn thật. Bước đi, quay hướng hay đổi dụng cụ thì tự thu cần. Mỗi lần thả câu tốn sức (3, mức Vàng trở lên 2). Thời gian kịp giật tính từ lúc phao chìm hiện lên màn hình, máy giật lag không bị mất cá oan. Giật cá xong mà vẫn giữ Space thì không tự lấy lực quăng tiếp (thả phím rồi giữ lại). Đổi dụng cụ lúc đang lấy lực thì bỏ quăng.

  | Mức cần | Các lần nhấp cách nhau | Chờ trung bình tới lúc cắn thật (từ lúc phao chạm nước) | Kịp giật trong (cá khó thì ngắn hơn) |
  |---|---|---|---|
  | Thường | 0,9–2,2 giây | 13,4 giây | 0,75 giây |
  | Đồng | 0,85–2 giây | 13 giây | 0,9 giây |
  | Bạc | 0,8–1,8 giây | 12,6 giây | 1,05 giây |
  | Vàng | 0,7–1,6 giây | 12,1 giây | 1,25 giây |
  | Kim cương | 0,6–1,4 giây | 11,5 giây | 1,5 giây |

  (Chờ tính từ lúc phao chạm nước: 5 giây bóng cá mới hiện, gần 1 giây bơi lại, rồi xen kẽ lượn quanh mồi và nhấp mồi, mỗi lần nhấp dài 0,75 giây.)

  Giá bán: cá rô 60.000đ, diếc 90.000đ, trê 160.000đ, chép 240.000đ, lóc 450.000đ, cao nhất là cá cờ 5.000.000đ; con to được trả thêm. Bán ở **hàng cá cô Lan** (sạp ngay sau cổng chợ làng), **bác Ngư** ở Hồ Trăng, **dì Biển** ở Bãi biển, đứng trước sạp bấm F: bán từng loài hoặc bán hết, ba nơi cùng giá. Cá xem trong kho đồ, từng loài một ô. Cần câu rèn ở lò rèn như các dụng cụ khác. Luật nằm ở `shared/fishing.ts` (dùng lại cho server).
- **Vật phẩm rơi ra**: phát cỏ, cuốc cỏ, chặt cành, gốc, cây thì vật phẩm (bó cỏ, bó củi, khúc gỗ) bật ra từ chỗ thu hoạch đúng lúc dụng cụ chạm, bay vòng cung, nảy trên đất một lần, nằm khoảng nửa giây rồi bị hút bay vào người (tăng tốc, nhỏ dần). Tới người thì ô túi đồ nảy lên, số tăng, và cái cuối cùng hiện chữ "+…". Mỗi loại tối đa 6 vật phẩm (nhiều hơn thì mỗi cái mang vài đơn vị). Vật phẩm đã vào túi (đã lưu) ngay khi chặt; chỉ số hiện trên túi chờ vật phẩm bay tới. Chuyển khu khi vật phẩm còn đang bay thì coi như đã nhận. Ô túi đồ dùng cùng hình bó cỏ, bó củi, khúc gỗ.
- **Camera góc nhìn thứ ba:** ở sau lưng và hơi cao hơn nhân vật. Kéo chuột để xoay, lăn chuột để gần xa, **Q** để đưa về sau lưng. W/S/A/D đi theo hướng camera đang nhìn; đi lâu thì camera từ từ xoay theo. Camera lùi trúng nhà thì tự áp sát lại, không chui vào trong. Lúc câu cá camera nâng lên và ngó ra chỗ phao để đầu nhân vật không che phao và bóng cá; lúc trang trí nhà camera lên cao hơn.
- **Điện thoại chỉ chơi khi cầm ngang:** cầm dọc thì hiện bảng nhắc xoay máy (`#turn` trong `client/index.html`) và game tạm dừng (`upright()` trong `client/src/touch.ts`). Máy Android có nút xoay giúp, iPhone thì người chơi tự xoay. Bố cục ngang phải dùng được từ khung 740×280 trở lên; báo bệnh và hơi men là dải riêng ở giữa phía trên, không nằm trong bảng chỉ số, để khỏi che nút ở góc phải.
- **Camera trong nhà** (nhà dân, lớp học và mọi công trình vào được sau này; `client/src/g3d/roomcam.ts`): **chỉ ngoài trời mới lăn chuột phóng xa gần được**, trong nhà khoảng cách cố định. Khung hình luôn nằm gọn trong phòng, không bao giờ lộ khoảng trống bên ngoài: bốn tia ở bốn góc màn hình phải chạm lòng phòng, camera tự trượt vừa đủ để giữ điều đó mà vẫn thấy nhân vật; đứng áp lưng vào tường thì camera nhìn chúi xuống thêm. Phòng có trần, xà ngang, ô cửa nhìn ra sân nắng. Khi trang trí, đưa con trỏ ra mép màn hình để ngó sang bên; ngó về phía bảng đang che thì bảng tự dời sang bên kia. Phòng mới chỉ cần khai báo `Room` là được áp dụng.
- Bảng phím góc trên trái tự thu gọn sau 20 giây; bấm **H** (hoặc bấm vào bảng) để mở, đóng.
- Phần thân nhà chắn đường được làm sâu thêm cho khớp nhà 3D (nhà tranh 150, hai gian 162, ba gian 188 px); cây trong vườn không đổi nên vườn đã lưu giữ nguyên. Ô trồng giờ tính theo đúng nhà đang có: nhà nhỏ thì được thêm đất; đổi sang nhà rộng hơn thì thợ dọn luống nằm dưới nền nhà mới, trả lại hạt của cây chưa chín và đưa nông sản chín về túi (`clearBuilt`). Cỏ, cành, gốc mọc sẵn vẫn theo cách tính cũ (`fieldCells`) để dữ liệu lưu không lệch.
- Đầu đường làng bên trái là đường ra chợ, đầu bên phải là đường sang trung tâm làng.
- Lối ra có thể nằm ở cả bốn mép khu (`sideOf`, `runOut` trong `shared/world.ts`); mặt nhựa là loại đất `asphalt`. Mô hình đồng ruộng, bến xe, biển ngã tư ở `client/src/g3d/places.ts`; lúa ở `rice()` trong `client/src/g3d/land.ts`.
- Chạy thử: mở `CHOI-THU.bat`, hoặc `npm install` (lần đầu) rồi `npm run dev`.
- Gian phòng, luật đặt đồ và cách bày mặc định ở `shared/interior.ts`; danh mục đồ ở `shared/homeware.ts`; mô hình đồ nội thất ở `client/src/g3d/furniture.ts`, `homeware.ts`, `homeware2.ts`, tường ở `client/src/g3d/room.ts`, mặt sàn ở `client/src/ground.ts`, phần trang trí ở `client/src/decor.ts`.
- Dụng cụ, mức, giá rèn, sức ở `shared/tools.ts`; vườn, cỏ cây mọc sẵn, luật dùng dụng cụ ở `shared/farm.ts`; mô hình dụng cụ ở `client/src/g3d/items.ts`, cỏ cây và lò rèn ở `client/src/g3d/models.ts`; biểu tượng ở `client/src/art/tools.js`; thanh dụng cụ, bảng lò rèn ở `client/src/work.ts`; phần hình trong vườn ở `client/src/g3d/work3d.ts`.
- Luật đi lại và cổng ở `shared/world.ts`, đường làng và các nhà ở `shared/village.ts` (danh sách `HOUSES`: số nhà, chủ nhà, kiểu nhà, xóm, mép đường). Hiện bản đồ khai báo bằng code, chưa dùng Tiled.

## 8. Cần lưu ý trước khi ra mắt
- **Giấy phép:** ở Việt Nam, game online có thu tiền thường phải xin giấy phép phát hành. Cần tìm hiểu kỹ trước khi mở bán đồ trang trí.
- **Độ tuổi và an toàn:** game có hẹn hò và kết hôn giữa người thật, nên cân nhắc giới hạn độ tuổi. Bắt buộc có chặn, báo cáo, lọc chat.
- **Chi phí server:** khoảng 100-300 nghìn đồng/tháng cho giai đoạn thử nghiệm, tăng theo số người chơi.

## 9. Việc còn để ngỏ (chốt khi đến giai đoạn tương ứng)
- Tên chính thức của game.
- Số ngày offline tối đa trước khi cho phép đơn phương ly hôn.
- Danh sách cụ thể cây trồng, vật nuôi, nghề và bảng giá cân bằng.
- Giới tính và ngoại hình nhân vật khi tạo; quy tắc kết hôn chi tiết.
- Cách xử lý đất của người bỏ game lâu (thu hồi sau X ngày?).
