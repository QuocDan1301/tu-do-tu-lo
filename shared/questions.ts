/*
 * Bài học và câu hỏi bốn môn ở trường làng. Mỗi môn 8 bài, mỗi bài có phần giảng ngắn và 5 câu hỏi;
 * môn Toán ra số mới mỗi lần. Đáp án đúng luôn đứng đầu trong dữ liệu, lúc ra đề mới xáo trộn.
 */
import type { SubjectId } from "./study";
import { vnd } from "./money";

export interface Quiz { q: string; a: string[]; right: number; why: string }
export interface Lesson { title: string; notes: string[]; ask: (i: number, rnd: () => number) => Quiz }
type Row = [q: string, right: string, w1: string, w2: string, w3: string, why: string];

/** Xáo bốn đáp án. */
function mix(q: string, right: string, wrong: string[], why: string, rnd: () => number): Quiz {
  const a = [right, ...wrong];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return { q, a, right: a.indexOf(right), why };
}
const L = (title: string, notes: string[], rows: Row[]): Lesson => ({ title, notes, ask: (i, rnd) => mix(rows[i][0], rows[i][1], rows[i].slice(2, 5), rows[i][5], rnd) });

const TIENG_VIET: Lesson[] = [
  L("Danh từ, động từ, tính từ", ["Danh từ chỉ người, vật, hiện tượng: cô giáo, con trâu, cơn mưa.", "Động từ chỉ hoạt động, trạng thái: cày, gặt, ngủ.", "Tính từ chỉ đặc điểm, tính chất: xanh, cao, chăm chỉ."], [
    ["Từ nào sau đây là động từ?", "gặt", "cánh đồng", "vàng óng", "nông dân", "“Gặt” chỉ hoạt động nên là động từ."],
    ["Từ nào sau đây là tính từ?", "chăm chỉ", "học bài", "quyển vở", "cô giáo", "“Chăm chỉ” chỉ đặc điểm của người nên là tính từ."],
    ["Trong câu “Đàn cò trắng bay qua đồng lúa”, từ nào là động từ?", "bay", "trắng", "đàn cò", "đồng lúa", "“Bay” là hoạt động của đàn cò."],
    ["Từ nào là danh từ chỉ hiện tượng tự nhiên?", "cơn mưa", "cái cày", "chạy nhảy", "mát mẻ", "“Cơn mưa” là hiện tượng tự nhiên; “cái cày” là danh từ chỉ đồ vật."],
    ["Nhóm nào gồm toàn tính từ?", "cao, xanh, ngọt", "cày, cấy, gặt", "trâu, bò, lợn", "chạy, nhanh, đường", "Cao, xanh, ngọt đều chỉ đặc điểm."],
  ]),
  L("Từ đồng nghĩa, từ trái nghĩa", ["Từ đồng nghĩa có nghĩa giống hoặc gần giống nhau: siêng năng, chăm chỉ.", "Từ trái nghĩa có nghĩa ngược nhau: cao và thấp, rộng và hẹp.", "Tục ngữ hay dùng cặp từ trái nghĩa cho dễ nhớ."], [
    ["Từ nào đồng nghĩa với “siêng năng”?", "chăm chỉ", "lười biếng", "thông minh", "khoẻ mạnh", "Siêng năng và chăm chỉ đều là chịu khó làm việc."],
    ["Từ nào trái nghĩa với “rộng rãi”?", "chật hẹp", "mênh mông", "bao la", "thoáng đãng", "Rộng rãi trái với chật hẹp."],
    ["Từ nào gần nghĩa nhất với “đất nước”?", "non sông", "mái nhà", "ruộng vườn", "dòng suối", "“Non sông” là cách gọi khác của đất nước."],
    ["Điền từ còn thiếu: “Gần mực thì đen, gần đèn thì …”", "rạng", "tối", "mờ", "xanh", "“Rạng” là sáng, trái nghĩa với “đen” trong câu tục ngữ."],
    ["Câu “Lên thác xuống ghềnh” có cặp từ trái nghĩa nào?", "lên, xuống", "thác, ghềnh", "lên, thác", "xuống, ghềnh", "“Lên” trái nghĩa với “xuống”."],
  ]),
  L("Viết đúng chính tả", ["“Giành” là tranh lấy: giành giải. “Dành” là để riêng: để dành.", "Trước e, ê, i viết ngh, gh, k. Các trường hợp còn lại viết ng, g, c.", "Phân biệt s và x: xuất sắc, sạch sẽ."], [
    ["Từ nào viết đúng chính tả?", "xuất sắc", "suất sắc", "xuất xắc", "suất xắc", "Viết đúng là “xuất sắc”."],
    ["Từ nào viết đúng chính tả?", "sạch sẽ", "xạch sẽ", "sạch xẽ", "xạch xẽ", "Viết đúng là “sạch sẽ”."],
    ["Điền từ: “Đội em cố gắng … giải nhất.”", "giành", "dành", "rành", "giằng", "Tranh lấy phần thắng thì viết “giành”."],
    ["Điền từ: “Mẹ … phần cơm cho bố.”", "dành", "giành", "rành", "giàng", "Để riêng cho ai thì viết “dành”."],
    ["Từ nào viết đúng chính tả?", "nghỉ ngơi", "ngỉ ngơi", "nghỉ nghơi", "ngỉ nghơi", "Trước “i” viết ngh, trước “ơ” viết ng."],
  ]),
  L("Dấu câu", ["Dấu chấm kết thúc câu kể, dấu chấm hỏi kết thúc câu hỏi.", "Dấu chấm than dùng trong câu cảm, câu khiến.", "Dấu phẩy tách các phần cùng loại; dấu hai chấm báo lời nói hoặc phần giải thích."], [
    ["Câu hỏi kết thúc bằng dấu gì?", "Dấu chấm hỏi", "Dấu chấm", "Dấu phẩy", "Dấu hai chấm", "Câu hỏi kết thúc bằng dấu chấm hỏi."],
    ["Cuối câu “Ôi, cánh đồng đẹp quá” nên đặt dấu gì?", "Dấu chấm than", "Dấu chấm hỏi", "Dấu hai chấm", "Dấu phẩy", "Đây là câu cảm nên dùng dấu chấm than."],
    ["Câu “Vườn nhà em có cam … bưởi và chuối.” Chỗ trống đặt dấu gì?", "Dấu phẩy", "Dấu chấm", "Dấu chấm hỏi", "Dấu chấm than", "Dấu phẩy tách các thứ được kể ra."],
    ["Dấu hai chấm dùng để làm gì?", "Báo sau đó là lời nói hoặc phần giải thích", "Kết thúc một câu hỏi", "Bày tỏ sự ngạc nhiên", "Kết thúc một câu kể", "Sau dấu hai chấm là lời nói của ai đó hoặc phần giải thích."],
    ["Câu kể thường kết thúc bằng dấu gì?", "Dấu chấm", "Dấu chấm hỏi", "Dấu phẩy", "Dấu hai chấm", "Câu kể kết thúc bằng dấu chấm."],
  ]),
  L("Chủ ngữ, vị ngữ, trạng ngữ", ["Chủ ngữ trả lời câu hỏi: Ai? Cái gì? Con gì?", "Vị ngữ trả lời câu hỏi: Làm gì? Thế nào? Là gì?", "Trạng ngữ cho biết thời gian, nơi chốn, nguyên nhân."], [
    ["Câu “Bác nông dân đang cày ruộng.” có chủ ngữ là gì?", "Bác nông dân", "đang cày", "ruộng", "đang cày ruộng", "Ai đang cày ruộng? Bác nông dân."],
    ["Câu “Đàn trâu gặm cỏ trên đê.” có vị ngữ là gì?", "gặm cỏ trên đê", "Đàn trâu", "trâu", "Đàn", "Đàn trâu làm gì? Gặm cỏ trên đê."],
    ["Chủ ngữ trả lời cho câu hỏi nào?", "Ai? Cái gì? Con gì?", "Làm gì?", "Ở đâu?", "Khi nào?", "Chủ ngữ nêu người, vật được nói tới."],
    ["Câu “Sáng nay, cô giáo khen cả lớp.” có trạng ngữ là gì?", "Sáng nay", "cô giáo", "khen", "cả lớp", "“Sáng nay” cho biết thời gian."],
    ["Dòng nào là câu có đủ chủ ngữ và vị ngữ?", "Mẹ em nấu cơm.", "Ở ngoài đồng.", "Những đám mây trên trời.", "Vào buổi sáng.", "“Mẹ em” là chủ ngữ, “nấu cơm” là vị ngữ."],
  ]),
  L("So sánh và nhân hoá", ["So sánh là đối chiếu hai sự vật có nét giống nhau, hay dùng từ: như, tựa, giống.", "Nhân hoá là gọi, tả đồ vật, con vật, cây cối như con người.", "Dùng hai cách này câu văn sinh động hơn."], [
    ["Câu “Trăng tròn như quả bóng” dùng biện pháp gì?", "So sánh", "Nhân hoá", "Điệp từ", "Nói quá", "Có từ “như” đối chiếu trăng với quả bóng."],
    ["Câu “Ông mặt trời thức dậy, mỉm cười” dùng biện pháp gì?", "Nhân hoá", "So sánh", "Điệp từ", "Liệt kê", "Mặt trời được gọi là ông, biết thức dậy, mỉm cười như người."],
    ["Trong câu “Mặt hồ phẳng lặng tựa tấm gương”, từ nào dùng để so sánh?", "tựa", "phẳng", "lặng", "tấm", "“Tựa” có nghĩa như “giống như”."],
    ["Câu nào có hình ảnh so sánh?", "Cánh đồng lúa như tấm thảm vàng.", "Cánh đồng lúa rất rộng.", "Lúa ngoài đồng đã chín.", "Bà con đang gặt lúa.", "Cánh đồng được so sánh với tấm thảm vàng."],
    ["Câu nào dùng nhân hoá?", "Chị gió thì thầm với hàng cau.", "Gió thổi mạnh qua hàng cau.", "Hàng cau cao như cột đình.", "Hàng cau có mười cây.", "Gió được gọi là chị và biết thì thầm."],
  ]),
  L("Từ ghép và từ láy", ["Từ ghép gồm các tiếng ghép lại vì có liên quan về nghĩa: xe đạp, nhà cửa.", "Từ láy có các tiếng lặp lại âm đầu, vần hoặc cả hai: lấp lánh, lom khom.", "Từ láy hay dùng để tả âm thanh, dáng vẻ."], [
    ["Từ nào là từ láy?", "lấp lánh", "bàn ghế", "sách vở", "nhà cửa", "“Lấp lánh” lặp âm đầu l."],
    ["Từ nào là từ ghép?", "xe đạp", "long lanh", "rì rào", "lom khom", "“Xe” và “đạp” ghép lại theo nghĩa."],
    ["Từ láy nào tả tiếng suối chảy?", "róc rách", "lom khom", "lấp lánh", "mênh mông", "“Róc rách” mô phỏng tiếng nước chảy."],
    ["Nhóm nào gồm toàn từ láy?", "xinh xắn, rực rỡ, lao xao", "ruộng vườn, trâu bò, nhà cửa", "hoa quả, sách vở, quần áo", "xe máy, xinh xắn, bàn ghế", "Xinh xắn, rực rỡ, lao xao đều lặp âm hoặc vần."],
    ["“Lom khom” dùng để tả điều gì?", "Dáng người cúi xuống", "Tiếng nước chảy", "Ánh sáng nhấp nháy", "Mùi hoa thơm", "“Lom khom” là dáng lưng cong, cúi thấp."],
  ]),
  L("Thành ngữ, tục ngữ", ["“Ăn quả nhớ kẻ trồng cây” dạy ta lòng biết ơn.", "“Có công mài sắt, có ngày nên kim” dạy ta kiên trì.", "“Lá lành đùm lá rách” dạy ta giúp đỡ người khó khăn."], [
    ["“Ăn quả nhớ kẻ trồng cây” khuyên ta điều gì?", "Biết ơn người đã giúp mình", "Ăn nhiều hoa quả", "Trồng thật nhiều cây", "Tiết kiệm tiền bạc", "Được hưởng thành quả thì nhớ ơn người làm ra."],
    ["“Có công mài sắt, có ngày nên kim” khuyên ta điều gì?", "Kiên trì thì sẽ thành công", "Nên học nghề rèn", "Phải biết tiết kiệm", "Làm việc gì cũng phải nhanh", "Bền bỉ thì việc khó cũng xong."],
    ["“Lá lành đùm lá rách” nói về điều gì?", "Giúp đỡ người khó khăn hơn mình", "Cách gói bánh chưng", "Cách chăm sóc cây", "Sự giàu có", "Người đủ đầy che chở người thiếu thốn."],
    ["Điền từ: “Học đi đôi với …”", "hành", "chơi", "ngủ", "nói", "“Hành” là thực hành, làm theo điều đã học."],
    ["Câu nào nói về sự đoàn kết?", "Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao", "Có công mài sắt, có ngày nên kim", "Uống nước nhớ nguồn", "Đói cho sạch, rách cho thơm", "Nhiều người chung sức thì làm được việc lớn."],
  ]),
];

const TU_NHIEN: Lesson[] = [
  L("Cây cần gì để sống", ["Rễ hút nước và muối khoáng trong đất.", "Lá nhờ ánh sáng mà tạo ra chất nuôi cây, nhả khí ô-xi.", "Hạt muốn nảy mầm cần đủ nước, không khí và độ ấm."], [
    ["Bộ phận nào của cây hút nước trong đất?", "Rễ", "Lá", "Hoa", "Quả", "Rễ nằm trong đất, hút nước và muối khoáng."],
    ["Lá cây cần gì để quang hợp?", "Ánh sáng", "Bóng tối", "Khói bụi", "Gió mạnh", "Cây chỉ quang hợp khi có ánh sáng."],
    ["Khi quang hợp, cây nhả ra khí gì?", "Ô-xi", "Các-bô-níc", "Ni-tơ", "Hi-đrô", "Quang hợp hút khí các-bô-níc, nhả khí ô-xi."],
    ["Vì sao phải tưới cây đều đặn?", "Vì cây cần nước để sống và lớn", "Để đất cứng lại", "Để đuổi chim", "Để lá đổi màu", "Thiếu nước cây sẽ ngừng lớn rồi héo."],
    ["Hạt nảy mầm cần những gì?", "Nước, không khí và độ ấm", "Bóng trăng và gió", "Đất thật khô", "Nước thật mặn", "Đủ ẩm, đủ ấm và có không khí thì hạt nảy mầm."],
  ]),
  L("Nước quanh ta", ["Nước có ba thể: rắn, lỏng, khí.", "Nước đóng băng ở 0 độ C, sôi ở khoảng 100 độ C.", "Hơi nước bay lên cao, gặp lạnh ngưng tụ thành mây rồi rơi xuống thành mưa."], [
    ["Ở điều kiện bình thường, nước sôi ở khoảng bao nhiêu độ C?", "100 độ", "50 độ", "80 độ", "200 độ", "Nước sôi ở khoảng 100 độ C."],
    ["Nước bắt đầu đóng băng ở bao nhiêu độ C?", "0 độ", "10 độ", "25 độ", "100 độ", "Ở 0 độ C nước chuyển sang thể rắn."],
    ["Mây được tạo thành từ đâu?", "Hơi nước ngưng tụ trên cao", "Khói bếp", "Bụi đường", "Cát bay", "Hơi nước lên cao gặp lạnh tụ lại thành những hạt nước nhỏ."],
    ["Nước ở thể rắn gọi là gì?", "Nước đá", "Hơi nước", "Nước mưa", "Sương", "Nước đá là nước ở thể rắn."],
    ["Phơi áo ướt dưới nắng thì áo khô vì sao?", "Nước bay hơi", "Nước đông lại", "Nước ngưng tụ", "Áo hút hết nước", "Nắng làm nước chuyển thành hơi bay đi."],
  ]),
  L("Các con vật", ["Thú đẻ con và nuôi con bằng sữa: trâu, bò, chó.", "Chim, cá, ếch đẻ trứng. Cá thở bằng mang.", "Ếch đẻ trứng dưới nước, trứng nở thành nòng nọc rồi mới thành ếch."], [
    ["Con vật nào đẻ trứng?", "Vịt", "Trâu", "Chó", "Lợn", "Vịt là loài chim, đẻ trứng."],
    ["Con vật nào nuôi con bằng sữa?", "Trâu", "Gà", "Cá chép", "Ếch", "Trâu là thú, đẻ con và nuôi con bằng sữa."],
    ["Cá thở bằng gì?", "Mang", "Phổi", "Da", "Vây", "Mang lấy khí ô-xi hoà tan trong nước."],
    ["Nòng nọc lớn lên thành con gì?", "Ếch", "Cá", "Lươn", "Tôm", "Nòng nọc mọc chân, rụng đuôi rồi thành ếch."],
    ["Con vật nào có ích cho ruộng lúa?", "Ếch", "Chuột đồng", "Ốc bươu vàng", "Châu chấu", "Ếch ăn sâu bọ, còn ba con kia phá lúa."],
  ]),
  L("Cơ thể người", ["Tim bơm máu đi khắp cơ thể. Phổi lấy khí ô-xi, thải khí các-bô-níc.", "Dạ dày và ruột tiêu hoá thức ăn.", "Xương nâng đỡ cơ thể. Người lớn có đủ thì được 32 chiếc răng."], [
    ["Bộ phận nào bơm máu đi khắp cơ thể?", "Tim", "Phổi", "Dạ dày", "Gan", "Tim co bóp để đẩy máu đi."],
    ["Phổi dùng để làm gì?", "Hít thở", "Tiêu hoá", "Suy nghĩ", "Bơm máu", "Phổi lấy ô-xi và thải khí các-bô-níc."],
    ["Dạ dày làm việc gì?", "Tiêu hoá thức ăn", "Lọc không khí", "Nâng đỡ cơ thể", "Bơm máu", "Dạ dày nhào trộn và tiêu hoá thức ăn."],
    ["Người lớn có đủ răng thì có bao nhiêu chiếc?", "32 chiếc", "20 chiếc", "24 chiếc", "40 chiếc", "Đủ cả răng khôn là 32 chiếc; trẻ em có 20 răng sữa."],
    ["Bộ xương giúp gì cho cơ thể?", "Nâng đỡ và bảo vệ cơ thể", "Tiêu hoá thức ăn", "Lấy khí ô-xi", "Cảm nhận mùi vị", "Xương làm khung nâng đỡ, che chở các cơ quan bên trong."],
  ]),
  L("Ăn uống và giữ vệ sinh", ["Cơm, khoai cho chất bột đường; thịt, cá, trứng cho chất đạm.", "Rau quả cho vitamin; cam, bưởi nhiều vitamin C.", "Rửa tay trước khi ăn, uống nước đã đun sôi."], [
    ["Quả nào có nhiều vitamin C?", "Cam", "Hạt lạc", "Củ khoai", "Hạt gạo", "Cam, bưởi, chanh đều giàu vitamin C."],
    ["Nhóm thức ăn nào giàu chất đạm?", "Thịt, cá, trứng", "Cơm, khoai, ngô", "Mỡ, dầu ăn", "Rau muống, rau cải", "Thịt, cá, trứng giúp cơ thể xây dựng cơ bắp."],
    ["Cơm và khoai cho ta nhiều chất gì?", "Chất bột đường", "Chất đạm", "Chất béo", "Vitamin C", "Chất bột đường cho năng lượng để hoạt động."],
    ["Vì sao phải rửa tay trước khi ăn?", "Để rửa trôi vi khuẩn gây bệnh", "Để tay thơm hơn", "Để ăn nhanh hơn", "Để tay đỡ lạnh", "Tay bẩn mang vi khuẩn vào miệng, dễ đau bụng."],
    ["Nên uống loại nước nào?", "Nước đã đun sôi", "Nước ao", "Nước ruộng", "Nước mưa hứng ngoài đường", "Đun sôi diệt được vi khuẩn trong nước."],
  ]),
  L("Trái Đất và Mặt Trời", ["Trái Đất tự quay một vòng hết khoảng 24 giờ, nên có ngày và đêm.", "Trái Đất đi một vòng quanh Mặt Trời hết khoảng 365 ngày.", "Mặt Trăng là vệ tinh của Trái Đất. Mặt Trời mọc ở hướng đông."], [
    ["Trái Đất tự quay một vòng hết khoảng bao lâu?", "24 giờ", "12 giờ", "7 ngày", "365 ngày", "Một vòng tự quay là một ngày đêm."],
    ["Trái Đất đi một vòng quanh Mặt Trời hết khoảng bao lâu?", "365 ngày", "30 ngày", "24 giờ", "100 ngày", "Một vòng quanh Mặt Trời là một năm."],
    ["Mặt Trời mọc ở hướng nào?", "Đông", "Tây", "Nam", "Bắc", "Mặt Trời mọc ở hướng đông, lặn ở hướng tây."],
    ["Mặt Trăng là gì của Trái Đất?", "Vệ tinh", "Ngôi sao", "Hành tinh lớn hơn", "Đám mây", "Mặt Trăng quay quanh Trái Đất nên là vệ tinh."],
    ["Vì sao có ngày và đêm?", "Vì Trái Đất tự quay", "Vì Mặt Trời tắt đi", "Vì mây che Mặt Trời", "Vì Mặt Trăng che Mặt Trời", "Phía quay về Mặt Trời là ngày, phía kia là đêm."],
  ]),
  L("Ánh sáng, âm thanh và điện", ["Vật rung động thì phát ra âm thanh.", "Ánh sáng đi nhanh hơn âm thanh rất nhiều. Vật cản sáng thì tạo ra bóng.", "Kim loại dẫn điện. Gỗ khô, nhựa, cao su thì cách điện."], [
    ["Vật nào dẫn điện tốt?", "Dây đồng", "Thanh gỗ khô", "Dép cao su", "Thước nhựa", "Đồng là kim loại, dẫn điện tốt."],
    ["Âm thanh phát ra khi vật làm sao?", "Rung động", "Đứng yên", "Phát sáng", "Nguội đi", "Mặt trống rung lên thì có tiếng."],
    ["Khi nào có bóng của một vật?", "Khi vật cản ánh sáng", "Khi vật phát ra tiếng", "Khi trời tối hẳn", "Khi vật bị ướt", "Vật chắn sáng thì phía sau có bóng."],
    ["Trời dông, vì sao thấy chớp trước rồi mới nghe sấm?", "Ánh sáng đi nhanh hơn âm thanh", "Sấm nổ sau chớp rất lâu", "Mắt ở gần hơn tai", "Mây giữ tiếng sấm lại", "Chớp và sấm xảy ra cùng lúc, nhưng ánh sáng tới trước."],
    ["Thấy dây điện đứt rơi xuống đất thì làm gì?", "Tránh xa và báo người lớn", "Nhặt lên cho gọn", "Lấy chân gạt đi", "Dội nước vào", "Dây có thể còn điện, lại gần rất nguy hiểm."],
  ]),
  L("Bảo vệ môi trường", ["Cây xanh giữ đất, làm không khí trong lành.", "Rác hữu cơ như vỏ rau, vỏ quả ủ được thành phân bón.", "Gió và ánh nắng là nguồn năng lượng sạch. Trời dông không đứng dưới cây to."], [
    ["Trời đang dông sét, việc nào không nên làm?", "Đứng dưới gốc cây to", "Vào trong nhà", "Đóng cửa sổ", "Rút phích cắm điện", "Cây cao dễ bị sét đánh."],
    ["Loại rác nào ủ được thành phân bón?", "Vỏ rau, vỏ quả", "Túi ni-lông", "Vỏ chai thuỷ tinh", "Vỏ lon", "Rác hữu cơ phân huỷ thành phân bón cho cây."],
    ["Việc nào giúp giữ sạch dòng sông?", "Không vứt rác xuống sông", "Đổ dầu xuống sông", "Rửa chai thuốc sâu ở sông", "Thả túi ni-lông xuống sông", "Không vứt rác thì nước sạch, cá tôm mới sống được."],
    ["Trồng nhiều cây có ích gì?", "Giữ đất và làm không khí trong lành", "Làm đất trôi nhanh hơn", "Làm trời nóng hơn", "Làm cạn nước sông", "Rễ cây giữ đất, lá cây nhả khí ô-xi."],
    ["Nguồn năng lượng nào là năng lượng sạch?", "Gió", "Than đá", "Dầu hoả", "Xăng", "Gió không gây khói và không bao giờ hết."],
  ]),
];

const CA_DAO: Lesson[] = [
  L("Công cha nghĩa mẹ", ["Công cha như núi Thái Sơn,", "Nghĩa mẹ như nước trong nguồn chảy ra.", "Một lòng thờ mẹ kính cha,", "Cho tròn chữ hiếu mới là đạo con."], [
    ["“Công cha như núi …”", "Thái Sơn", "Ba Vì", "Tản Viên", "Trường Sơn", "Câu ca dao là “Công cha như núi Thái Sơn”."],
    ["“Nghĩa mẹ như …”", "nước trong nguồn chảy ra", "biển rộng mênh mông", "dòng sông quê mình", "mưa rào mùa hạ", "“Nghĩa mẹ như nước trong nguồn chảy ra.”"],
    ["“Cho tròn chữ … mới là đạo con.”", "hiếu", "nghĩa", "tình", "nhân", "Chữ “hiếu” là lòng kính yêu cha mẹ."],
    ["Bài ca dao này nói về điều gì?", "Công ơn cha mẹ", "Tình bạn", "Cảnh đẹp núi non", "Việc đồng áng", "Bài ca dao nhắc con cái nhớ công ơn cha mẹ."],
    ["“Một lòng thờ mẹ … cha.”", "kính", "thương", "nhớ", "giúp", "“Một lòng thờ mẹ kính cha.”"],
  ]),
  L("Anh em một nhà", ["Anh em như thể tay chân,", "Rách lành đùm bọc, dở hay đỡ đần.", "Khôn ngoan đối đáp người ngoài,", "Gà cùng một mẹ chớ hoài đá nhau."], [
    ["“Anh em như thể …”", "tay chân", "núi sông", "cây cối", "trời mây", "“Anh em như thể tay chân”, gắn bó không rời."],
    ["“Rách lành …, dở hay đỡ đần.”", "đùm bọc", "chia đôi", "mặc kệ", "đổi thay", "“Đùm bọc” là che chở, giúp đỡ nhau."],
    ["“Gà cùng một mẹ chớ hoài …”", "đá nhau", "xa nhau", "quên nhau", "theo nhau", "Con một nhà thì đừng gây gổ với nhau."],
    ["“Gà cùng một mẹ” là hình ảnh chỉ ai?", "Anh chị em trong nhà", "Đàn gà ngoài vườn", "Người đi chợ", "Bạn mới quen", "Mượn đàn gà để nói về anh chị em."],
    ["Hai câu ca dao này khuyên ta điều gì?", "Anh em phải thương yêu nhau", "Nên nuôi nhiều gà", "Phải giỏi cãi lý", "Nên ở một mình", "Anh em phải đùm bọc, hoà thuận."],
  ]),
  L("Đoàn kết, thương người", ["Bầu ơi thương lấy bí cùng, tuy rằng khác giống nhưng chung một giàn.", "Nhiễu điều phủ lấy giá gương, người trong một nước phải thương nhau cùng.", "Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao."], [
    ["“Bầu ơi thương lấy … cùng.”", "bí", "mướp", "gấc", "dưa", "“Bầu ơi thương lấy bí cùng.”"],
    ["“Tuy rằng khác giống nhưng chung một …”", "giàn", "vườn", "nhà", "mẹ", "Bầu và bí cùng leo chung một giàn."],
    ["“Nhiễu điều phủ lấy …”", "giá gương", "bàn thờ", "mâm cơm", "chiếc nón", "Nhiễu điều là tấm lụa đỏ, phủ lên giá gương."],
    ["“… chụm lại nên hòn núi cao.”", "Ba cây", "Hai cây", "Năm cây", "Mười cây", "“Ba cây chụm lại nên hòn núi cao.”"],
    ["Ba câu ca dao này cùng khuyên ta điều gì?", "Yêu thương, đoàn kết", "Chăm trồng cây", "Tiết kiệm", "Dậy sớm", "Cả ba câu đều nói về thương yêu, đoàn kết."],
  ]),
  L("Hạt gạo mồ hôi", ["Cày đồng đang buổi ban trưa,", "Mồ hôi thánh thót như mưa ruộng cày.", "Ai ơi bưng bát cơm đầy,", "Dẻo thơm một hạt, đắng cay muôn phần."], [
    ["“Cày đồng đang buổi …”", "ban trưa", "ban mai", "chiều tà", "sương sớm", "Cày giữa trưa nắng nên càng vất vả."],
    ["“Mồ hôi thánh thót như … ruộng cày.”", "mưa", "sương", "suối", "nắng", "Mồ hôi rơi nhiều như mưa."],
    ["“Ai ơi bưng … đầy.”", "bát cơm", "chén nước", "mâm quả", "thúng thóc", "“Ai ơi bưng bát cơm đầy.”"],
    ["“Dẻo thơm một hạt, … muôn phần.”", "đắng cay", "ngọt bùi", "vui vẻ", "sung sướng", "Hạt gạo dẻo thơm phải đổi bằng bao vất vả."],
    ["Bài ca dao nhắc ta điều gì?", "Quý hạt gạo, biết ơn người làm ruộng", "Không nên cày buổi trưa", "Nên ăn thật nhiều cơm", "Cách nấu cơm dẻo", "Mỗi hạt gạo là công sức của người nông dân."],
  ]),
  L("Nhớ quê nhà", ["Anh đi anh nhớ quê nhà,", "Nhớ canh rau muống, nhớ cà dầm tương.", "Nhớ ai dãi nắng dầm sương,", "Nhớ ai tát nước bên đường hôm nao."], [
    ["“Anh đi anh nhớ …”", "quê nhà", "bạn bè", "dòng sông", "phố phường", "“Anh đi anh nhớ quê nhà.”"],
    ["“Nhớ canh rau muống, nhớ … dầm tương.”", "cà", "cá", "dưa", "cua", "Cà dầm tương là món ăn quen thuộc ở quê."],
    ["Người đi xa nhớ món canh nào?", "Canh rau muống", "Canh chua", "Canh bí đỏ", "Canh cải", "“Nhớ canh rau muống, nhớ cà dầm tương.”"],
    ["“Nhớ ai … bên đường hôm nao.”", "tát nước", "gánh lúa", "hái sen", "chăn trâu", "“Nhớ ai tát nước bên đường hôm nao.”"],
    ["“Dãi nắng dầm sương” nói về điều gì?", "Sự vất vả khi làm đồng", "Cảnh đi chơi xa", "Cách phơi thóc", "Thời tiết đẹp", "Làm việc ngoài trời từ sớm tới khuya rất vất vả."],
  ]),
  L("Bông sen trong đầm", ["Trong đầm gì đẹp bằng sen,", "Lá xanh, bông trắng lại chen nhị vàng.", "Nhị vàng, bông trắng, lá xanh,", "Gần bùn mà chẳng hôi tanh mùi bùn."], [
    ["“Trong đầm gì đẹp bằng …”", "sen", "súng", "cúc", "đào", "Bài ca dao ca ngợi hoa sen."],
    ["“Lá xanh, bông trắng lại chen …”", "nhị vàng", "nhị hồng", "nụ đỏ", "hương thơm", "“Lá xanh, bông trắng lại chen nhị vàng.”"],
    ["“Gần bùn mà chẳng hôi tanh …”", "mùi bùn", "mùi cá", "mùi rêu", "mùi cỏ", "Sen mọc từ bùn mà vẫn thơm."],
    ["Bông sen trong bài có màu gì?", "Trắng", "Tím", "Xanh", "Cam", "“Lá xanh, bông trắng”."],
    ["Bài ca dao mượn hoa sen để ca ngợi điều gì?", "Phẩm chất trong sạch của con người", "Người giàu có", "Người nói giỏi", "Cảnh chợ quê", "Ở nơi khó khăn vẫn giữ mình trong sạch."],
  ]),
  L("Trông trời trông đất", ["Chuồn chuồn bay thấp thì mưa, bay cao thì nắng, bay vừa thì râm.", "Mau sao thì nắng, vắng sao thì mưa.", "Đêm tháng năm chưa nằm đã sáng, ngày tháng mười chưa cười đã tối."], [
    ["“Chuồn chuồn bay thấp thì …”", "mưa", "nắng", "râm", "gió", "Chuồn chuồn bay thấp là sắp mưa."],
    ["“Chuồn chuồn bay cao thì …”", "nắng", "mưa", "râm", "bão", "“Bay cao thì nắng, bay vừa thì râm.”"],
    ["“Mau sao thì nắng, … thì mưa.”", "vắng sao", "đầy sao", "sao sáng", "sao rơi", "Trời ít sao là nhiều mây, dễ mưa."],
    ["“Đêm tháng năm chưa nằm đã …”", "sáng", "tối", "mưa", "ngủ", "Đêm mùa hè rất ngắn."],
    ["“Ngày tháng mười chưa cười đã tối” nói gì về ngày mùa đông?", "Ngày rất ngắn", "Ngày rất dài", "Ngày rất nóng", "Ngày hay mưa", "Mùa đông trời tối sớm."],
  ]),
  L("Con trâu, cây lúa", ["Trâu ơi ta bảo trâu này, trâu ra ngoài ruộng trâu cày với ta.", "Cấy cày vốn nghiệp nông gia, ta đây trâu đấy ai mà quản công.", "Bao giờ cây lúa còn bông, thì còn ngọn cỏ ngoài đồng trâu ăn."], [
    ["“Trâu ơi ta … trâu này.”", "bảo", "gọi", "hỏi", "khen", "“Trâu ơi ta bảo trâu này.”"],
    ["“Trâu ra ngoài ruộng trâu … với ta.”", "cày", "bừa", "chơi", "đi", "“Trâu ra ngoài ruộng trâu cày với ta.”"],
    ["“Cấy cày vốn nghiệp …”", "nông gia", "ông cha", "quê ta", "nhà ta", "“Nông gia” là nhà làm ruộng."],
    ["“Bao giờ cây lúa còn …”", "bông", "xanh", "nước", "đồng", "“Bao giờ cây lúa còn bông.”"],
    ["Bài ca dao cho thấy người nông dân coi con trâu như thế nào?", "Như người bạn cùng làm ăn", "Như đồ vật để bán", "Như con vật đáng sợ", "Như khách tới chơi", "Người nông dân trò chuyện, hứa hẹn với trâu như với bạn."],
  ]),
];

// ---------------------------------------------------------------- TOÁN
type Rnd = () => number;
const int = (r: Rnd, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const one = <T>(r: Rnd, l: T[]) => l[Math.floor(r() * l.length)];
const vn = (n: number) => (Number.isInteger(n) ? n.toLocaleString("vi-VN") : String(Math.round(n * 100) / 100).replace(".", ","));
/** Câu có đáp số là số: `off` là các đáp số sai hay gặp, thiếu thì lấy số lân cận. */
function num(q: string, right: number, unit: string, off: number[], why: string, r: Rnd): Quiz {
  const bad: number[] = [], add = (v: number) => bad.length < 3 && v > 0 && v !== right && Number.isInteger(v * 10) && !bad.includes(v) && bad.push(v);
  off.forEach(add);
  const gap = Number.isInteger(right) ? (right >= 1000 ? 100 : right >= 60 ? 10 : 1) : 0.5;
  for (let i = 1; bad.length < 3; i++) add(right + gap * i), add(right - gap * i);
  const u = unit ? ` ${unit}` : "", put = (v: number) => (unit === "đ" ? vnd(v) : unit === "%" ? `${vn(v)}%` : vn(v) + u);
  return mix(q, put(right), bad.map(put), why, r);
}
const M = (title: string, notes: string[], rows: ((r: Rnd) => Quiz)[]): Lesson => ({ title, notes, ask: (i, rnd) => rows[i](rnd) });

const TOAN: Lesson[] = [
  M("Cộng, trừ trong phạm vi 1000", ["Đặt tính thẳng hàng: đơn vị dưới đơn vị, chục dưới chục.", "Cộng quá 10 thì nhớ 1 sang hàng bên trái.", "Trừ không được thì mượn 1 ở hàng bên trái."], [
    (r) => { const a = int(r, 125, 480), b = int(r, 115, 470); return num(`${a} + ${b} = ?`, a + b, "", [a + b - 10, a + b + 10, a + b + 1], `${a} + ${b} = ${a + b}.`, r); },
    (r) => { const b = int(r, 115, 380), c = int(r, 125, 480), a = b + c; return num(`${a} - ${b} = ?`, c, "", [c + 10, c - 10, c - 1], `${a} - ${b} = ${c}.`, r); },
    (r) => { const a = int(r, 140, 260), b = int(r, 120, 230); return num(`Nhà em hái ${a} quả cam buổi sáng, ${b} quả buổi chiều. Cả ngày hái được bao nhiêu quả?`, a + b, "quả", [a + b + 10, a + b - 10, Math.abs(a - b)], `${a} + ${b} = ${a + b} quả.`, r); },
    (r) => { const b = int(r, 80, 190), c = int(r, 110, 300); return num(`Đàn vịt có ${b + c} con, bán đi ${b} con. Còn lại bao nhiêu con?`, c, "con", [c + 10, c - 10, 2 * b + c], `${b + c} - ${b} = ${c} con.`, r); },
    (r) => { const a = int(r, 120, 300), d = int(r, 15, 60); return num(`Ruộng nhà Tí thu ${a} kg thóc, nhà Na thu nhiều hơn ${d} kg. Nhà Na thu bao nhiêu?`, a + d, "kg", [a - d, a + d + 10, a + d - 10], `Nhiều hơn thì cộng: ${a} + ${d} = ${a + d} kg.`, r); },
  ]),
  M("Nhân và chia", ["Phép nhân là cộng nhiều số giống nhau: 4 × 3 = 4 + 4 + 4.", "Phép chia là chia đều thành các phần bằng nhau.", "Làm nhân, chia trước; cộng, trừ sau."], [
    (r) => { const a = int(r, 12, 25), b = int(r, 3, 9); return num(`${a} × ${b} = ?`, a * b, "", [a * b + b, a * b - b, a * b + 10], `${a} × ${b} = ${a * b}.`, r); },
    (r) => { const b = int(r, 3, 9), c = int(r, 11, 24); return num(`${b * c} : ${b} = ?`, c, "", [c + 1, c - 1, c + 10], `${b} × ${c} = ${b * c} nên ${b * c} : ${b} = ${c}.`, r); },
    (r) => { const a = int(r, 5, 12), b = int(r, 4, 9); return num(`Mỗi luống trồng ${a} cây su hào, có ${b} luống. Tất cả bao nhiêu cây?`, a * b, "cây", [a + b, a * b + a, a * b - a], `${a} × ${b} = ${a * b} cây.`, r); },
    (r) => { const b = int(r, 4, 8), c = int(r, 6, 15); return num(`Chia đều ${b * c} quả trứng vào ${b} giỏ. Mỗi giỏ có bao nhiêu quả?`, c, "quả", [c + 1, c - 1, c + 2], `${b * c} : ${b} = ${c} quả.`, r); },
    (r) => { const a = int(r, 10, 40), b = int(r, 3, 9), c = int(r, 3, 9); return num(`${a} + ${b} × ${c} = ?`, a + b * c, "", [(a + b) * c, a + b + c, a + b * c + b], `Nhân trước: ${b} × ${c} = ${b * c}, rồi cộng ${a} được ${a + b * c}.`, r); },
  ]),
  M("Chu vi, diện tích", ["Chu vi hình chữ nhật = (dài + rộng) × 2.", "Diện tích hình chữ nhật = dài × rộng.", "Hình vuông: chu vi = cạnh × 4, diện tích = cạnh × cạnh."], [
    (r) => { const b = int(r, 4, 9), a = b + int(r, 2, 8); return num(`Thửa ruộng dài ${a} m, rộng ${b} m. Diện tích bao nhiêu mét vuông?`, a * b, "", [(a + b) * 2, a + b, a * b + b], `${a} × ${b} = ${a * b} mét vuông.`, r); },
    (r) => { const b = int(r, 4, 12), a = b + int(r, 2, 9); return num(`Mảnh vườn dài ${a} m, rộng ${b} m. Rào quanh vườn hết bao nhiêu mét?`, (a + b) * 2, "m", [a + b, a * b, (a + b) * 2 + 2], `(${a} + ${b}) × 2 = ${(a + b) * 2} m.`, r); },
    (r) => { const a = int(r, 5, 12); return num(`Sân hình vuông cạnh ${a} m. Diện tích bao nhiêu mét vuông?`, a * a, "", [a * 4, a * 2, a * a + a], `${a} × ${a} = ${a * a} mét vuông.`, r); },
    (r) => { const a = int(r, 6, 20); return num(`Ao hình vuông cạnh ${a} m. Đi một vòng quanh ao dài bao nhiêu mét?`, a * 4, "m", [a * 2, a * a, a * 3], `${a} × 4 = ${a * 4} m.`, r); },
    (r) => { const b = int(r, 4, 9), a = b + int(r, 2, 6); return num(`Hình chữ nhật có diện tích ${a * b} mét vuông, chiều rộng ${b} m. Chiều dài bao nhiêu mét?`, a, "m", [a + 1, a - 1, a * b - b], `${a * b} : ${b} = ${a} m.`, r); },
  ]),
  M("Phân số", ["Tử số ở trên, mẫu số ở dưới. Mẫu số cho biết chia làm mấy phần bằng nhau.", "Cộng hai phân số cùng mẫu: cộng tử số, giữ nguyên mẫu số.", "Tìm phân số của một số: lấy số đó chia cho mẫu rồi nhân với tử."], [
    (r) => { const d = one(r, [7, 9, 11]), a = int(r, 1, 3), b = int(r, 1, 3); return mix(`${a}/${d} + ${b}/${d} = ?`, `${a + b}/${d}`, [`${a + b}/${d * 2}`, `${a + b + 1}/${d}`, `${a + b}/${d + 1}`], `Giữ nguyên mẫu số: ${a} + ${b} = ${a + b}, được ${a + b}/${d}.`, r); },
    (r) => { const d = int(r, 3, 6), t = 2, u = int(r, 4, 9); return num(`${t}/${d} của ${d * u} kg gạo là bao nhiêu?`, t * u, "kg", [u, t * u + t, d * u - t], `${d * u} : ${d} × ${t} = ${t * u} kg.`, r); },
    (r) => { const d = one(r, [3, 5, 7]), k = int(r, 2, 4), n = d === 3 ? 2 : one(r, [2, 3]); return mix(`Phân số nào bằng ${n}/${d}?`, `${n * k}/${d * k}`, [`${n + k}/${d + k}`, `${n * k}/${d}`, `${n}/${d * k}`], `Nhân cả tử và mẫu với ${k}: ${n * k}/${d * k}.`, r); },
    (r) => { const n = int(r, 1, 2), ds = one(r, [[3, 5, 7, 8], [4, 5, 7, 9], [3, 4, 6, 10]]); return mix("Phân số nào lớn nhất?", `${n}/${ds[0]}`, ds.slice(1).map((d) => `${n}/${d}`), "Cùng tử số thì mẫu số càng nhỏ, phân số càng lớn.", r); },
    (r) => { const d = int(r, 5, 9), a = int(r, 1, d - 3); return mix(`Cái bánh chia ${d} phần bằng nhau, ăn mất ${a} phần. Còn lại bao nhiêu phần của cái bánh?`, `${d - a}/${d}`, [`${d - a - 1}/${d}`, `${d - a}/${d + 1}`, `${d - a + 1}/${d + 1}`], `Còn ${d} - ${a} = ${d - a} phần, tức ${d - a}/${d}.`, r); },
  ]),
  M("Đi chợ tính tiền", ["Thành tiền = giá một món × số lượng.", "Tiền thối lại = tiền đưa - tiền hàng. Tiền lãi = tiền bán - tiền vốn.", "Giảm 10% là bớt đi một phần mười giá."], [
    (r) => { const p = int(r, 3, 9) * 5, n = int(r, 3, 8); return num(`Một mớ rau giá ${vnd(p)}. Mua ${n} mớ hết bao nhiêu tiền?`, p * n, "đ", [p * n + p, p * n - p, p + n], `${vnd(p)} × ${n} = ${vnd(p * n)}.`, r); },
    (r) => { const c = int(r, 12, 38) * 10; return num(`Mua hàng hết ${vnd(c)}, đưa người bán ${vnd(500)}. Được thối lại bao nhiêu?`, 500 - c, "đ", [500 - c + 10, 500 - c + 100, 500 - c - 10], `${vnd(500)} - ${vnd(c)} = ${vnd(500 - c)}.`, r); },
    (r) => { const v = int(r, 10, 30) * 10, l = int(r, 3, 9) * 10; return num(`Vốn mua ${vnd(v)}, bán được ${vnd(v + l)}. Lãi bao nhiêu?`, l, "đ", [v + l, l + 10, l + 100], `${vnd(v + l)} - ${vnd(v)} = ${vnd(l)}.`, r); },
    (r) => { const p = int(r, 2, 9) * 100; return num(`Cái nón giá ${vnd(p)}, giảm 10%. Giá sau khi giảm là bao nhiêu?`, p * 0.9, "đ", [p - 10, p * 0.1, p * 0.8], `10% của ${vnd(p)} là ${vnd(p / 10)}, còn ${vnd(p * 0.9)}.`, r); },
    (r) => { const p = one(r, [10, 20, 25, 50]), a = int(r, 2, 8) * 20; return num(`${p}% của ${a} là bao nhiêu?`, (a * p) / 100, "", [a / 2 + p, a - p, (a * p) / 100 + 5], `${a} × ${p} : 100 = ${vn((a * p) / 100)}.`, r); },
  ]),
  M("Quãng đường, vận tốc, thời gian", ["Quãng đường = vận tốc × thời gian.", "Vận tốc = quãng đường : thời gian.", "Thời gian = quãng đường : vận tốc."], [
    (r) => { const v = int(r, 10, 16), t = int(r, 2, 4); return num(`Xe đạp đi ${v} km mỗi giờ. Đi ${t} giờ được bao nhiêu ki-lô-mét?`, v * t, "km", [v + t, v * t + v, v * t - t], `${v} × ${t} = ${v * t} km.`, r); },
    (r) => { const v = int(r, 6, 10) * 5, t = int(r, 2, 4); return num(`Xe máy đi ${v * t} km hết ${t} giờ. Mỗi giờ đi được bao nhiêu ki-lô-mét?`, v, "km", [v + 5, v - 5, v * t - t], `${v * t} : ${t} = ${v} km mỗi giờ.`, r); },
    (r) => { const v = int(r, 4, 6), t = int(r, 2, 5); return num(`Đi bộ ${v} km mỗi giờ. Đi ${v * t} km hết mấy giờ?`, t, "giờ", [t + 1, t + 2, v * t - v], `${v * t} : ${v} = ${t} giờ.`, r); },
    (r) => { const h = int(r, 6, 8), m = int(r, 2, 8) * 5; return num(`Đi từ ${h} giờ, tới nơi lúc ${h + 1} giờ ${m} phút. Đi hết bao nhiêu phút?`, 60 + m, "phút", [m, 60 - m, 50 + m], `Một giờ là 60 phút, thêm ${m} phút là ${60 + m} phút.`, r); },
    (r) => { const v = int(r, 4, 8) * 10; return num(`Xe khách chạy ${v} km mỗi giờ. Trong nửa giờ chạy được bao nhiêu ki-lô-mét?`, v / 2, "km", [v * 2, v / 2 + 5, v / 2 + 10], `${v} : 2 = ${v / 2} km.`, r); },
  ]),
  M("Đổi đơn vị đo", ["1 km = 1000 m, 1 m = 100 cm.", "1 tấn = 10 tạ, 1 tạ = 100 kg, 1 yến = 10 kg.", "1 giờ = 60 phút, 1 phút = 60 giây."], [
    (r) => { const a = int(r, 2, 9); return num(`${a} km = ? m`, a * 1000, "m", [a * 100, a * 10, a * 10000], `1 km = 1000 m nên ${a} km = ${vn(a * 1000)} m.`, r); },
    (r) => { const a = int(r, 2, 9); return num(`${a} tạ thóc = ? kg`, a * 100, "kg", [a * 10, a * 1000, a * 100 + 10], `1 tạ = 100 kg nên ${a} tạ = ${a * 100} kg.`, r); },
    (r) => { const a = int(r, 2, 6); return num(`${a} giờ = ? phút`, a * 60, "phút", [a * 100, a * 10, a * 60 + 30], `1 giờ = 60 phút nên ${a} giờ = ${a * 60} phút.`, r); },
    (r) => { const a = int(r, 2, 8), b = int(r, 1, 9) * 5; return num(`${a} m ${b} cm = ? cm`, a * 100 + b, "cm", [a * 10 + b, a * 1000 + b, a + b], `${a} m = ${a * 100} cm, thêm ${b} cm là ${a * 100 + b} cm.`, r); },
    (r) => { const a = int(r, 2, 9); return num(`${a} yến khoai = ? kg`, a * 10, "kg", [a * 100, a * 1000, a * 10 + 5], `1 yến = 10 kg nên ${a} yến = ${a * 10} kg.`, r); },
  ]),
  M("Trung bình cộng và tìm x", ["Trung bình cộng = tổng các số chia cho số các số.", "Tìm số hạng chưa biết: lấy tổng trừ số hạng đã biết.", "Tìm thừa số chưa biết: lấy tích chia cho thừa số đã biết."], [
    (r) => { const m = int(r, 10, 30), d = int(r, 2, 8); return num(`Trung bình cộng của ${m - d} và ${m + d} là bao nhiêu?`, m, "", [2 * m, m + d, m + 1], `(${m - d} + ${m + d}) : 2 = ${m}.`, r); },
    (r) => { const m = int(r, 12, 30), d = int(r, 1, 6); return num(`Ba ngày hái được ${m - d}, ${m} và ${m + d} quả. Trung bình mỗi ngày hái bao nhiêu quả?`, m, "quả", [m * 3, m + 1, m - 1], `Tổng ${m * 3}, chia 3 được ${m} quả.`, r); },
    (r) => { const a = int(r, 15, 60), x = int(r, 15, 60); return num(`x + ${a} = ${a + x}. Tìm x.`, x, "", [2 * a + x, x + 10, x - 1], `x = ${a + x} - ${a} = ${x}.`, r); },
    (r) => { const a = int(r, 3, 9), x = int(r, 6, 15); return num(`${a} × x = ${a * x}. Tìm x.`, x, "", [a * x - a, x + 1, x - 1], `x = ${a * x} : ${a} = ${x}.`, r); },
    (r) => { const a = int(r, 15, 50), x = int(r, 40, 90); return num(`x - ${a} = ${x}. Tìm x.`, x + a, "", [Math.abs(x - a), x + a + 10, x + a - 10], `x = ${x} + ${a} = ${x + a}.`, r); },
  ]),
];

export const BANK: Record<SubjectId, Lesson[]> = { tieng_viet: TIENG_VIET, toan: TOAN, tu_nhien: TU_NHIEN, ca_dao: CA_DAO };
