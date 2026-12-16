# BAREM CHẤM ĐIỂM VÀ KHUNG KIẾN THỨC CHƯƠNG 3 MÔN HỆ THỐNG THÔNG MINH

Tài liệu này tổng hợp chuẩn xác Barem chấm điểm giữa kỳ, toàn bộ nội dung bài giảng Chương 3 (*Phần 1: 31 slides*, *Phần 2: 24 slides*) và quy ước trích dẫn từ giáo trình `Chon_AI_book.pdf` (Russell & Norvig, 2010).

---

## 1. Barem chấm điểm giữa kỳ

| Tiêu chí chấm điểm | Trọng số | Yêu cầu để đạt điểm tối đa | Lưu ý kiểm tra khi viết báo cáo |
| :--- | :---: | :--- | :--- |
| Tìm hiểu lý thuyết | 1.0 đ | Cô đọng, đúng trọng tâm, gắn trực tiếp lý thuyết vào đề tài đang làm; không sao chép lan man | Kết mỗi phần lý thuyết (quy trình C3, AI/PEAS/Learning Agent, thuật toán) phải chỉ rõ **áp dụng vào phần nào của đề tài** |
| Phân tích thiết kế | 6.0 đ | Đầy đủ yêu cầu, Use Case + đặc tả, sơ đồ luồng nghiệp vụ, thiết kế CSDL, kiến trúc, môi trường triển khai và UI/UX | Là phần trọng tâm (60% điểm); tách bạch rõ **đã cài đặt trong mã nguồn** và **phương án thiết kế đề xuất** |
| Thiết kế cho sự thông minh | 2.0 đ | Bám sát toàn bộ khung Chương 3: Trải nghiệm thông minh, dữ liệu, mô hình, độ đo, tổ chức vận hành và khắc phục lỗi | Phải phủ đủ 5 phần của Slide Chương 3 (Quy trình, Triển khai, Tổ chức, Tradeoffs, Đạo đức) gắn với ngữ cảnh website phụ kiện |
| Trình bày | 1.0 đ | Định dạng `.docx` chuyên nghiệp, mục lục tự động, hình/bảng đánh số rõ ràng, độ phân giải cao, dễ đọc không cần thuyết trình | Tuân thủ đánh số tối đa 2 cấp (`1.1.`, `2.3.`); ưu tiên bảng biểu, sơ đồ rõ nét và giải thích ngắn gọn |
| Khuyến khích | +0.5 đ | Có thử nghiệm sơ bộ (Proof of Concept/Baseline), UI thể hiện trạng thái dự đoán đúng/sai, và bảng ánh xạ rõ ràng ở Phụ lục | Báo cáo kết quả PoC/test thực tế từ repo; minh họa UI trạng thái dự đoán; lập bảng ánh xạ Chương 3 đầy đủ ở Phụ lục |

---

## 2. Khung kiến thức bắt buộc từ Slide Chương 3

*(Đối chiếu trực tiếp từ `C3 - Xay dung va Trien khai HT thong minh - 1.pdf` [31 slides] và `C3 - Xay dung va Trien khai HT thong minh - 2.pdf` [24 slides].)*

### 2.1. Quy trình xây dựng (6 bước — Part 1, Slides 3–12)

1. **Tìm hiểu bài toán (Slides 3–5):**
   - Đặt câu hỏi cốt lõi: *Thông minh có phải là cách tiếp cận phù hợp không?* Mô tả các loại vấn đề có thể hưởng lợi từ Hệ thống thông minh và các thuộc tính cần thiết để hệ thống hoạt động.
   - Phân loại theo **4 dạng tổng quát**:
     1. *Những vấn đề lớn:* Đòi hỏi nhiều công sức để giải quyết; có rất nhiều biến số và điều kiện cần giải quyết; có thể cung cấp cho người dùng thứ mà họ thấy có giá trị $\Rightarrow$ người dùng có thể hỗ trợ trong quá trình cải thiện.
     2. *Các vấn đề mở:* Cần tiếp tục phát triển theo thời gian; không có một giải pháp cố định nào cả; phải tiếp tục và liên tục, đòi hỏi nhiều công việc hơn, không có hồi kết.
     3. *Các bài toán thay đổi theo thời gian:* Câu trả lời có thể đúng ngày hôm nay nhưng ngày mai sẽ là sai; sự thay đổi nhanh và không thể đoán trước; đòi hỏi khả năng phát hiện điều gì đó đã thay đổi và thích ứng đủ nhanh để có ý nghĩa.
     4. *Các vấn đề khó nội tại:* Khó tìm ra cách giải quyết (ví dụ trên slide: hiểu giọng nói, nhận dạng đối tượng trong hình, dự báo thời tiết…).
2. **Xác định mục tiêu (Slides 6–7):**
   - Là yếu tố quyết định thành công trong Hệ thống thông minh và rất khó để đạt được mục tiêu đúng.
   - **3 tiêu chí của mục tiêu hiệu quả:**
     1. Truyền đạt kết quả mong muốn – mỗi người phải có thể hiểu được thành công là như thế nào.
     2. Mục tiêu có thể đạt được.
     3. Mục tiêu có thể đo lường được $\Rightarrow$ có thể tối ưu nó.
   - Mục tiêu có thể rất trừu tượng hoặc mang tính cụ thể (như kết quả của người dùng). Nếu không có các mục tiêu hiệu quả, Hệ thống thông minh gần như chắc chắn sẽ lãng phí thời gian, tiền bạc và thất bại.
3. **Thu thập dữ liệu (Slides 8–9):**
   - Hệ thống thông minh có thể làm việc với mọi loại dữ liệu, kể cả dữ liệu thô; dữ liệu tốt tạo ra tiềm năng trí tuệ lớn hơn.
   - **Nguồn dữ liệu (3 hướng):**
     - Cho phép người dùng chỉnh sửa dữ liệu để tăng sự thông minh.
     - Kết nối hệ thống thông minh với kết quả.
     - Kết nối hệ thống thông minh với đầu ra.
   - **Thuộc tính của dữ liệu tốt (4 tiêu chuẩn):**
     - Chứa ngữ cảnh và kết quả.
     - Bao hàm được những gì người dùng muốn làm với hệ thống.
     - Phản ánh được các tương tác thực tế với hệ thống.
     - Có ít thành kiến (dữ liệu từ suy nghĩ chủ quan).
4. **Xác định độ đo (Slide 10):**
   - Các mục tiêu có thể được đo lường thông qua **phép đo từ xa**:
     - Chờ đợi các kết quả trở nên rõ ràng, bằng cách sử dụng đánh giá của con người.
     - Hỏi người dùng về trải nghiệm của họ.
   - Lưu ý: Các mục tiêu rất khó đạt được đúng.
5. **Áp dụng Học máy (Slide 11):**
   - Có thể thành công đối với bài toán khó; giúp hệ thống hiểu ngữ cảnh mà người dùng gặp phải và đưa ra dự đoán về ngữ cảnh và kết quả cho họ.
   - **Các dạng dự đoán:** phân loại, ước tính xác suất, hồi quy, ước tính một số từ ngữ cảnh, tìm kiếm sự phù hợp,…
   - **Chi phí thời gian và công sức lớn** ở hai điểm: (1) khó khăn trong việc hiểu vấn đề; (2) thu thập dữ liệu đủ nhiều và đủ tốt.
6. **Bảo trì và cải thiện (Slide 12):**
   - Giám sát để đảm bảo mô hình đang hoạt động như mong đợi và sửa chữa nếu nó bắt đầu vượt quá tầm kiểm soát.
   - *Ví dụ bảo trì:* kiểm tra phát hiện sự thay đổi không mong muốn của dữ liệu.
   - *Ví dụ cải thiện:* chạy lại thuật toán huấn luyện trên dữ liệu mới.

### 2.2. Triển khai hệ thống (Part 1, Slides 13–31)

- **Các thành phần hệ thống — Trải nghiệm thông minh (Slides 13–18):**
  - Cốt lõi của mọi Hệ thống thông minh là sự kết nối giữa trí thông minh và người dùng, gọi là **trải nghiệm thông minh**.
  - **4 vai trò của một trải nghiệm thông minh hiệu quả:**
    1. *Thể hiện trí thông minh cho người dùng (Slide 14):* Trí thông minh đưa ra dự đoán về thế giới, người dùng và điều gì sẽ xảy ra tiếp theo; trải nghiệm thông minh sử dụng dự đoán này để thay đổi những gì người dùng nhìn thấy và tương tác (ví dụ slide: TV tự giảm âm lượng khi rất chắc chắn người dùng đang ngủ).
    2. *Đạt được các mục tiêu của hệ thống (Slides 15–16):* Thể hiện trí thông minh theo cách đạt mục tiêu; giúp người dùng có kết quả tốt; khi thông minh là đúng, thúc đẩy người dùng hướng tới các hành động đạt mục tiêu (ví dụ slide: hệ thống đèn tự động cân bằng 2 mục tiêu là giảm điện năng tiêu thụ và giảm nguy cơ người cao tuổi vấp ngã bị thương).
    3. *Giảm thiểu mọi sai sót thông minh (Slide 17):* Khi thiết kế cần chú ý 3 câu hỏi/khía cạnh:
       - Những loại sai lầm mà trí thông minh sẽ mắc phải?
       - Lỗi diễn ra thường xuyên không?
       - Những lỗi khiến người dùng phải trả giá: (a) *Người dùng nhận ra lỗi và sửa nó* vs. (b) *Người dùng không thể nhận ra lỗi*.
    4. *Tạo dữ liệu để phát triển hệ thống (Slide 18):* Dữ liệu là các ví dụ về những điều đang xảy ra trên thế giới và kết quả đã xảy ra để cải thiện theo thời gian; cần ghi nhận theo **3 khía cạnh**:
       1. Ngữ cảnh của sự tương tác.
       2. Hành động mà người dùng đã thực hiện.
       3. Kết quả.
- **Môi trường triển khai (Slide 19):**
  - Hệ thống thông minh phải được biểu diễn theo cách dễ dàng phân phối và thực thi một cách an toàn.
  - **5 vấn đề cần kiểm soát để thực thi an toàn:**
    1. Thông tin về những gì đang diễn ra trong hệ thống tại một thời điểm.
    2. Các thuộc tính của nội dung mà người dùng đang tương tác.
    3. Lịch sử tương tác của người dùng.
    4. Thuộc tính của người dùng.
    5. Bất kỳ chỉ số cảm biến nào có liên quan.
- **Kiến trúc triển khai (Slide 20):**
  - Liên quan đến việc chọn mô hình nào để chạy, cách kết nối nó vào hệ thống để tạo tác động tích cực và thiệt hại tối thiểu do sai lầm.
  - **3 cách triển khai:**
    1. Đóng gói tri thức mới vào một tập tin, đưa lên máy khách và ghi đè tri thức cũ.
    2. Sao chép tri thức mới vào máy chủ đang lưu trữ và khởi động lại quá trình chạy.
    3. Phân vùng tri thức thành phần chạy trên máy khách, phần chạy trên dịch vụ và phần chạy trên back-end, rồi triển khai các phần phù hợp đến đúng vị trí.
- **Quản lý các ràng buộc (Slides 21–22):**
  - Hệ thống thông minh cần phù hợp với hiện thực vận hành qua **7 ràng buộc**:
    1. Không được sử dụng quá nhiều CPU hoặc RAM.
    2. Phải đủ nhỏ để phân phối đến những nơi cần phân phối.
    3. Phải sử dụng các đầu vào có sẵn trong thời gian chạy – chính xác như người dùng sẽ sử dụng hệ thống.
    4. Chi phí phát triển tri thức và duy trì nó trong suốt vòng đời hệ thống phải hợp lý.
    5. Quá trình tạo ra tri thức phải mạnh mẽ trước những thay đổi trong nhân sự và lỗi của con người.
    6. Quá trình tạo ra tri thức phải đủ nhanh để có ý nghĩa thực tiễn.
    7. Tri thức tạo ra phải đủ chính xác để đạt được các mục tiêu của hệ thống. Yếu tố **"đủ thông minh"** là linh hoạt theo điều kiện sử dụng (cần cực kỳ thông minh $\Rightarrow$ độ chính xác cao; không yêu cầu cao $\Rightarrow$ độ chính xác mức thấp đã có thể thành công).
- **Thu thập dữ liệu từ xa (Slides 23–25):**
  - Cần đủ dữ liệu để hiểu vấn đề, đánh giá và đảm bảo hiệu quả (không chỉ là dữ liệu riêng tự tạo); phương pháp học máy cần nhiều dữ liệu đào tạo.
  - **2 vấn đề lấy dữ liệu:**
    1. *Dữ liệu khởi động (`bootstrap`) trí thông minh (Slide 24):* Tìm dữ liệu trên web (hình ảnh, văn bản); tạo dữ liệu từ thực tế (tốn thời gian và kinh phí); thu thập các nguồn dữ liệu tốt (chi phí lớn để mua). Lượng dữ liệu cần thiết để khởi động phụ thuộc vào độ khó của vấn đề.
    2. *Dữ liệu sử dụng từ người dùng (Slide 25):* Gắn việc thu thập dữ liệu với các tác vụ người dùng (quá trình sử dụng tự tạo ra dữ liệu); tạo trải nghiệm người dùng để thu thập dữ liệu (ví dụ tạo ứng dụng giải trí). Lượng dữ liệu nhiều là tốt; có thể thử nghiệm liên tục các lượng khác nhau để xác định ngưỡng phù hợp.
- **Kiểm thử và đánh giá hệ thống (Slides 26–31):**
  - Quá trình tìm kiếm lặp đi lặp lại: tạo ứng viên mới, so sánh với ứng viên trước đó và chọn cái tốt hơn dựa trên 3 câu hỏi: (1) Nên sử dụng cái nào trong hệ thống? (2) Cái nào sẽ ít gây ra rắc rối hơn? (3) Một trong hai có đủ tốt để giao cho khách hàng hay chưa?
  - **2 phương pháp đánh giá chính (Slide 27):**
    - *Đánh giá trực tuyến:* giới thiệu với khách hàng và xem họ phản hồi như thế nào.
    - *Đánh giá ngoại tuyến:* xem hệ thống hoạt động tốt như thế nào trên dữ liệu được ghi lại qua lịch sử sử dụng.
  - **3 đặc tính của sự thông minh hiệu quả (Slides 28–31):**
    1. *Khái quát hóa (Slide 29):* Hoạt động tốt trên những điều chưa biết tại thời điểm tạo trí thông minh; đặt hệ thống vào tình huống chưa từng thấy trước đây và đo lường mức độ thích nghi.
    2. *Những loại lỗi (Slide 30):* Một số sai lầm gây nhiều rắc rối hơn các sai lầm khác; trong dự đoán phân loại có thể mắc 2 loại lỗi: kết luận là `true` trong khi thực tế là `false` (*False Positive*) và kết luận là `false` trong khi thực tế là `true` (*False Negative*).
    3. *Phân bố lỗi (Slide 31):* Phải hoạt động tốt cho tất cả người dùng, không tập trung sai lầm vào một miền con cụ thể nào; đây là vấn đề khó phát hiện vì có rất nhiều miền con có thể dẫn đến tình trạng này.

### 2.3. Tổ chức hệ thống và Khắc phục lỗi (Part 2, Slides 3–18)

- **Phối hợp các thành phần hệ thống (Slides 3–5):**
  - Mục đích: Giải quyết tất cả sai lầm và vấn đề, cân bằng mọi thứ để Hệ thống thông minh tạo ra giá trị cao nhất có thể cho người dùng và cho doanh nghiệp.
  - Nguyên tắc: *Xây dựng Hệ thống thông minh và điều phối chúng là những hoạt động rất khác nhau, yêu cầu tư duy rất khác nhau, và cả hai đều rất quan trọng để đạt được thành công.*
  - **6 lý do cần điều phối (Slide 4):**
    1. Các thay đổi mục tiêu của Hệ thống thông minh.
    2. Người dùng của Hệ thống thông minh thay đổi.
    3. Vấn đề thay đổi.
    4. Trí thông minh thay đổi.
    5. Chi phí chạy Hệ thống thông minh thay đổi.
    6. Ai đó cố gắng lạm dụng Hệ thống thông minh.
  - **4 lợi ích của việc phối hợp (Slide 5):**
    1. Giúp đạt được các mục tiêu một cách đáng tin cậy theo thời gian.
    2. Giảm nhẹ sai lầm một cách hiệu quả.
    3. Tăng quy mô hiệu quả theo thời gian, sao cho tối ưu chi phí duy trì hệ thống ở trạng thái tốt.
    4. Khi hệ thống xuống cấp từ từ, không cần nhiều nỗ lực thủ công để giữ ở trạng thái ổn định.
- **Tích hợp vào môi trường sử dụng (Slides 6–10) — 5 yếu tố cần hướng đến để tận dụng tối đa khả năng hệ thống:**
  1. *Giám sát Tiêu chí Thành công (Slide 7):* Kiểm soát hệ thống có đạt mục tiêu hay không và kiểm soát các yếu tố quan trọng góp phần vào tiêu chí thành công; thực hiện giám sát dựa trên cảnh báo đối với các tiêu chí và yếu tố đó.
  2. *Kiểm tra các tương tác (Slide 8):* Thu thập tất cả số liệu đo lường liên quan đến tương tác của người dùng; dùng công cụ đo lường từ xa các loại tương tác cụ thể; dùng trình duyệt web để xem chia sẻ về trải nghiệm của người dùng hệ thống.
  3. *Cân bằng trải nghiệm (Slide 9):* Tạo cơ hội tối ưu hóa trải nghiệm; những tính năng thông minh có độ chính xác kém được cải thiện theo thời gian hoặc giảm mức độ thông minh.
  4. *Ghi đè tri thức (Slide 9):* Xác định một số ngữ cảnh phổ biến và mã hóa thủ công câu trả lời để tối ưu hóa.
  5. *Tạo tri thức mới (Slide 10):* Kiểm soát thời điểm và cách thức thông tin được cập nhật và triển khai; thêm các nguồn thông tin mới; kiểm soát cách kết hợp trí thông minh; thử các thuật toán máy học mới, kỹ thuật tính năng mới và kết hợp thông tin chi tiết mới; thử các tính năng mới.
- **Khắc phục lỗi (Slides 11–18):**
  - **3 loại sai lầm hệ thống có thể mắc phải (Slide 12):**
    1. Sai lầm phát sinh do ảnh hưởng về phần cứng: mạng internet, bộ nhớ,…
    2. Hệ thống thông minh tự động hóa một số thứ mà người dùng không mong muốn.
    3. Với các hệ thống thông minh trong công nghiệp, có thể mắc sai lầm khi ra quyết định xử lý sự cố.
  - **4 lý do Hệ thống thông minh có thể mắc sai lầm (Slides 13–17):**
    1. *Hệ thống ngừng hoạt động (Slide 14):* Vấn đề triển khai — máy tính gặp sự cố, đường truyền mạng internet/nội bộ bị chậm, dữ liệu đầu vào gặp trường hợp lỗi ngoại lệ.
    2. *Mô hình ngừng hoạt động (Slide 15):* Vấn đề triển khai (rất khó phát hiện) — tập tin mô hình bị hư hỏng, không đồng bộ với mã nguồn chương trình, hoặc tập tin tri thức không đồng bộ với môi trường thực thi.
    3. *Lỗi về vấn đề thông minh (Slide 16):* Không dễ sửa chữa — tri thức tạo ra không phù hợp với thế giới xung quanh (dữ liệu huấn luyện không phù hợp với bài toán cần giải quyết); khi mô hình tạo tri thức phức tạp, có thể phát sinh lỗi khi kết hợp các tri thức trong quá trình thực hiện sự thông minh.
    4. *Suy giảm trí thông minh (Slide 17):* Thường xảy ra với bài toán mở khi: (1) ngữ cảnh mới xuất hiện theo thời gian, (2) ý nghĩa của ngữ cảnh thay đổi theo thời gian; dữ liệu huấn luyện cho vấn đề mới mất thời gian để tích lũy.
  - **4 cách giảm thiểu sai lầm (Slide 18):**
    1. *Đầu tư vào tri thức:* Tăng cường dữ liệu huấn luyện liên quan đến ngữ cảnh; cung cấp nhiều tài nguyên hơn về con người và công cụ để tạo trí thông minh.
    2. *Cân bằng trải nghiệm:* Giảm bớt yêu cầu về mức độ thông minh.
    3. *Điều chỉnh các thông số quản lý.*
    4. *Ghi đè lỗi.*

### 2.4. Vấn đề Tradeoffs trong xây dựng Hệ thống thông minh (Part 2, Slides 19–21)

- **Khái niệm:** *Tradeoffs* chỉ sự đánh đổi khi lựa chọn một quyết định (bỏ ra một nguồn lực để thu được nguồn lực khác mong muốn); xây dựng Hệ thống thông minh liên quan nhiều đến đánh đổi giữa **sự thông minh** và **chi phí về thời gian, nguồn vốn**.
- **6 câu hỏi đánh đổi cần xác định cho hệ thống:**
  1. Quy mô chất lượng thông minh với tính toán trong thời gian chạy như thế nào?
  2. Trí thông minh có thể đạt được như thế nào với một giới hạn RAM cụ thể?
  3. Cần lên kế hoạch cập nhật tri thức bao nhiêu lần mỗi tuần?
  4. Hệ thống thu được lợi ích gì từ việc thêm các mục cụ thể vào ngữ cảnh, đặc biệt là những mục tốn kém nhất để thực hiện?
  5. Độ trễ `end-to-end` của việc thực thi thông tin trên một thiết lập phần cứng cụ thể là gì?
  6. Những sai lầm tác động đến khách hàng tồi tệ nhất mà trí tuệ có thể sẽ mắc phải là gì?
- **Nguyên tắc giảm thiểu:** *Thiết kế hệ thống thông minh có tính linh hoạt sẽ giảm thiểu nhiều sự đánh đổi.*

### 2.5. Đạo đức trong xây dựng Hệ thống thông minh (Part 2, Slides 22–23)

- **Nguyên lý cốt lõi (Slide 22):**
  - Hệ thống thông minh có thể bị đầu độc $\Rightarrow$ hoạt động không theo mong muốn; hệ thống thành công cần chuẩn bị cơ chế tự bảo vệ khỏi bị lạm dụng.
  - Bên cạnh các nguy cơ như hệ thống thông thường (mất cắp thông tin, chiếm quyền điều khiển…), Hệ thống thông minh còn có nguy cơ đặc trưng ở mức cao hơn.
  - *Tác hại từ kẻ xấu là cao, tác hại từ chính người xây dựng Hệ thống thông minh còn cao hơn nữa.*
- **3 nguy cơ đặc trưng (Slide 23):**
  1. *Hệ thống nhiều người dùng:* Nguy cơ bị tấn công nhiều hơn do có nhiều cơ hội thành công hơn.
  2. *Có thể tương tác với nội dung do người dùng tạo:* Hệ thống thông minh quyết định nội dung hiển thị, nên nếu bị tấn công, nội dung sẽ bị thay đổi theo hướng không mong muốn.
  3. *Phát sinh sai lầm:* Hệ thống thông minh có thể hỗ trợ người dùng ở mức sâu; khi đó, sai lầm sẽ có tác hại rất lớn.

### 2.6. Study case mẫu trong Slide (Part 2, Slide 24)

- Slide minh họa cấu trúc 8 mục khi áp dụng Chương 3 vào một bài toán thực tế (*Xây dựng hệ thống xác định phân khúc cho dòng điện thoại thông minh mới*):
  1. Tìm hiểu bài toán
  2. Xác định mục tiêu
  3. Thu thập dữ liệu
  4. Xác định độ đo
  5. Các thành phần của hệ thống
  6. Môi trường triển khai
  7. Kiến trúc triển khai
  8. Kiểm thử và đánh giá hệ thống

---

## 3. Bảng ánh xạ thuật ngữ (Tiếng Việt Slide $\leftrightarrow$ Tiếng Anh chuyên ngành)

| Thuật ngữ trong Slide / Giáo trình | Thuật ngữ tiếng Anh tương ứng | Nguồn đối chiếu |
| :--- | :--- | :--- |
| Hành động hợp lý / Tác tử thông minh | *Acting Rationally / Intelligent Agent* | Russell & Norvig (2010), Ch. 1.1, Ch. 2 |
| Môi trường tác vụ & PEAS | *Task Environment & PEAS (Performance measure, Environment, Actuators, Sensors)* | Russell & Norvig (2010), Ch. 2.3 |
| Tác tử học tập (4 thành phần) | *Learning Agent (Performance element, Learning element, Critic, Problem generator)* | Russell & Norvig (2010), Ch. 2.4 |
| Khởi động dữ liệu | *Bootstrap* | Slide C3 Part 1 (Slide 23–24) |
| Phép đo từ xa / Đo lường từ xa | *Telemetry* | Slide C3 Part 1 (Slide 10), Part 2 (Slide 8) |
| Trải nghiệm thông minh | *Intelligent Experience* | Slide C3 Part 1 (Slide 13–18) |
| Đánh giá trực tuyến / ngoại tuyến | *Online Evaluation / Offline Evaluation* | Slide C3 Part 1 (Slide 27) |
| Khái quát hóa | *Generalization* | Slide C3 Part 1 (Slide 28–29) |
| Kết luận `true` khi thực tế `false` / `false` khi thực tế `true` | *False Positive (FP) / False Negative (FN)* | Slide C3 Part 1 (Slide 30) |
| Phân bố lỗi trên miền con | *Error Distribution (across sub-domains/sub-populations)* | Slide C3 Part 1 (Slide 31) |
| Sự đánh đổi & độ trễ đầu-cuối | *Tradeoffs & End-to-End Latency* | Slide C3 Part 2 (Slide 19–21) |
| Cây quyết định / $k$-láng giềng gần nhất | *Decision Trees / k-Nearest Neighbors (k-NN)* | Russell & Norvig (2010), Ch. 18.3, Ch. 18.8.1 |
| Kiểm định chéo / Quá khớp | *Cross-validation / Overfitting* | Russell & Norvig (2010), Ch. 18.4, Ch. 18.8 |
| Naive Bayes / Phân loại văn bản & Truy xuất thông tin | *Naive Bayes / Text Classification & Information Retrieval (Precision, Recall, IDF, BM25)* | Russell & Norvig (2010), Ch. 13.5, Ch. 20.2, Ch. 22.2–22.3 |
| Đạo đức và rủi ro AI | *The Ethics and Risks of Developing Artificial Intelligence* | Russell & Norvig (2010), Ch. 26.3 |

---

## 4. Quy ước nguồn tài liệu tham khảo

- **Quy trình xây dựng, triển khai, tổ chức, tradeoffs, đạo đức:** Bài giảng Chương 3 môn Hệ thống thông minh (*Phần 1 & Phần 2*).
- **Khái niệm AI (`Acting Rationally`), Tác tử thông minh (`PEAS`, `Learning Agent`), thuật toán học máy & xử lý ngôn ngữ/truy xuất thông tin cổ điển (`Ch. 13.5` Bayes/Naive Bayes, `Ch. 18` Decision Trees, k-NN & thực hành ML, `Ch. 20` Statistical Learning & EM, `Ch. 22` Text Classification & IR) và đạo đức AI (`Ch. 26.3`):**
  Russell, S. J., & Norvig, P. (2010). *Artificial Intelligence: A Modern Approach* (3rd ed.). Prentice Hall. *(Lưu ý: `Ch. 24` trong giáo trình là Perception/Computer Vision, không dùng cho bài toán gợi ý sản phẩm văn bản/hành vi nếu không có xử lý ảnh).*
- **Các thuật toán và framework hiện đại/chuyên biệt ngoài phạm vi R&N 2010** (như **FP-Growth** qua thư viện `mlxtend`, **K-Means / TF-IDF / Cosine Similarity** qua `scikit-learn`, cùng **FastAPI**, **Express**, **Prisma**, **Next.js**): Trích dẫn trực tiếp từ tài liệu kỹ thuật chính thức (Official Docs) hoặc bài báo gốc tương ứng với thành phần thực tế đang dùng trong repository.
