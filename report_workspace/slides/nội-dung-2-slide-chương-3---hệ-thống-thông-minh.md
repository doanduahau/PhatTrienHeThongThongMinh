# CHƯƠNG 3: XÂY DỰNG VÀ TRIỂN KHAI HỆ THỐNG THÔNG MINH

*(Tài liệu tổng hợp cấu trúc và nội dung cốt lõi từ 2 bộ slide bài giảng Chương 3 để làm nguồn tham chiếu cho AI Agent khi viết báo cáo)*

---

## PHẦN 1: QUY TRÌNH XÂY DỰNG VÀ TRIỂN KHAI HỆ THỐNG THÔNG MINH (SLIDE 1)

### 1. Quy trình 6 bước xây dựng Hệ thống thông minh

1. **Tìm hiểu bài toán (Phân loại bài toán phù hợp với HT thông minh):**

   * **Vấn đề lớn (Large problems):** Có rất nhiều biến số, điều kiện, quy tắc phức tạp không thể lập trình cứng toàn bộ.
   * **Vấn đề mở (Open-ended problems):** Không có một giải pháp cố định duy nhất, không gian bài toán phát triển liên tục.
   * **Bài toán thay đổi theo thời gian (Time-changing problems):** Xu hướng, hành vi người dùng hoặc môi trường biến động nhanh và khó đoán trước.
   * **Vấn đề khó nội tại (Intrinsically hard problems):** Các tác vụ mà con người làm dễ nhưng khó mô tả bằng quy tắc tường minh (nhận dạng hình ảnh, hiểu ngôn ngữ tự nhiên, dự báo hành vi...).

2. **Xác định mục tiêu:**

   * Mục tiêu phải truyền đạt rõ kết quả mong muốn, có tính khả thi (đạt được) và **đo lường được** để tối ưu hóa.
   * Cần phân tách và liên kết giữa **mục tiêu trừu tượng** (mục tiêu nghiệp vụ/tổ chức) và **mục tiêu cụ thể của người dùng** (tác vụ thực tế người dùng cần hoàn thành).

3. **Thu thập dữ liệu:**

   * Dữ liệu chất lượng cao cần hội tụ 4 đặc điểm:
     * Chứa đầy đủ **ngữ cảnh (Context)** và **kết quả (Outcome)**.
     * Bao hàm được **ý định thực sự của người dùng**.
     * Phản ánh đúng **tương tác thực tế** trong môi trường vận hành.
     * Có **ít thành kiến chủ quan** (bias) nhất có thể.

4. **Xác định độ đo (Metrics):**

   * Dùng để đánh giá mức độ đạt được mục tiêu của hệ thống thông qua 3 kênh chính:
     * **Phép đo từ xa (Telemetry):** Thu thập tự động các chỉ số hành vi, thời gian phản hồi, tỷ lệ chấp nhận/từ chối gợi ý.
     * **Đánh giá của con người (Human Evaluation):** Chuyên gia hoặc người gán nhãn chấm điểm chất lượng đầu ra.
     * **Khảo sát trải nghiệm người dùng (User Surveys):** Thu nhận cảm nhận trực tiếp về độ hữu ích và mức độ hài lòng.

5. **Áp dụng Học máy (Machine Learning):**

   * Lựa chọn dạng bài toán dự đoán phù hợp: phân loại (classification), ước tính xác suất (probability estimation), hồi quy (regression), tìm kiếm sự phù hợp/gợi ý (matching/ranking)...
   * Cân nhắc kỹ **chi phí hiểu vấn đề** và **chi phí chuẩn bị dữ liệu** (thường chiếm phần lớn công sức dự án).

6. **Bảo trì và cải thiện:**

   * Giám sát liên tục để phát hiện các thay đổi bất thường của dữ liệu đầu vào hoặc hành vi môi trường.
   * Tổ chức quy trình huấn luyện lại (retraining) mô hình trên dữ liệu mới để duy trì chất lượng.

---

### 2. Triển khai Hệ thống thông minh

#### 2.1. Thiết kế Trải nghiệm thông minh (4 vai trò cốt lõi)

1. **Thể hiện trí thông minh cho người dùng:** Thay đổi giao diện, nội dung hoặc hành vi tương tác dựa trên kết quả dự đoán và mức độ tin cậy của mô hình.
2. **Đạt được các mục tiêu của hệ thống:** Khi mô hình dự đoán đúng, trải nghiệm phải thúc đẩy người dùng hành động đúng hướng để đạt mục tiêu nghiệp vụ và mục tiêu cá nhân.
3. **Giảm thiểu mọi sai sót thông minh:**
   * Phân loại rõ các dạng sai lầm và tần suất xảy ra.
   * Phân biệt giữa **lỗi người dùng có thể nhận ra & dễ dàng sửa được** với **lỗi người dùng không thể nhận ra** (cần cơ chế phòng ngừa chặt hơn).
4. **Tạo dữ liệu để phát triển hệ thống:** Thiết kế vòng lặp tương tác ghi nhận đầy đủ 3 khía cạnh:

   $$
   \text{Ngữ cảnh tương tác (Context)} \rightarrow \text{Hành động người dùng (Action)} \rightarrow \text{Kết quả (Outcome)}
   $$

#### 2.2. Môi trường triển khai (5 yếu tố kiểm soát an toàn)

Khi tích hợp mô hình vào môi trường thực, cần kiểm soát và ghi nhận 5 nhóm thông tin:

1. Trạng thái hiện tại của hệ thống.
2. Thuộc tính của nội dung mà người dùng đang tương tác.
3. Lịch sử tương tác trước đó.
4. Thuộc tính của người dùng.
5. Các chỉ số cảm biến liên quan (nếu hệ thống có sử dụng thiết bị/cảm biến).

#### 2.3. Kiến trúc triển khai tri thức (3 hướng chính)

1. **Đóng gói tệp ghi đè lên máy khách (Client-side):** Nhanh, giảm tải máy chủ nhưng bị giới hạn bởi tài nguyên thiết bị và khó cập nhật tức thời.
2. **Sao chép lên máy chủ và khởi động lại/cập nhật dịch vụ (Server-side):** Dễ quản lý, tận dụng tài nguyên lớn nhưng phụ thuộc mạng và độ trễ truyền tải.
3. **Phân vùng chạy đồng thời (Hybrid):** Chia nhỏ tác vụ thông minh chạy phối hợp giữa máy khách – dịch vụ trung gian – hệ thống back-end.

#### 2.4. Quản lý các ràng buộc vận hành

* **Tài nguyên tính toán:** Không tiêu tốn quá nhiều CPU/RAM.
* **Kích thước:** Đủ nhỏ gọn để phân phối và tải nhanh.
* **Dữ liệu thời gian chạy:** Chỉ sử dụng đúng các đầu vào thực sự sẵn có tại thời điểm suy luận (inference).
* **Chi phí vòng đời:** Đảm bảo chi phí vận hành, lưu trữ và bảo trì hợp lý.
* **Tính bền vững:** Hệ thống vận hành ổn định trước sự thay đổi nhân sự và sai sót của con người.
* **Tốc độ tạo tri thức:** Đủ nhanh để bắt kịp tốc độ thay đổi của bài toán.
* **Độ chính xác "đủ thông minh":** Không chạy theo độ chính xác tuyệt đối bằng mọi giá mà xác định ngưỡng đủ dùng linh hoạt theo yêu cầu bài toán.

#### 2.5. Thu thập dữ liệu từ xa (Telemetry & Bootstrap)

* **Dữ liệu khởi động (Bootstrap):** Dùng khi hệ thống mới chưa có người dùng — có thể thu thập từ web, tự tạo từ kịch bản thực tế, hoặc mua từ nguồn dữ liệu chất lượng.
* **Dữ liệu trong quá trình sử dụng:** Gắn tự nhiên vào tác vụ thường ngày của người dùng hoặc thiết kế trải nghiệm khuyến khích thu thập phản hồi; thử nghiệm ở nhiều mức dung lượng dữ liệu để tìm ngưỡng hiệu quả.

---

## PHẦN 2: KIỂM THỬ, TỔ CHỨC HỆ THỐNG, TRADEOFFS VÀ ĐẠO ĐỨC (SLIDE 2)

### 3. Kiểm thử và Đánh giá hệ thống

* Thực hiện so sánh lặp đi lặp lại giữa các mô hình/phiên bản ứng viên thông qua 2 hình thức:
  * **Đánh giá ngoại tuyến (Offline Evaluation):** Đánh giá trên tập dữ liệu lịch sử trước khi đưa ra thực tế.
  * **Đánh giá trực tuyến (Online Evaluation):** Đánh giá dựa trên phản hồi và tương tác của khách hàng thực (ví dụ: A/B testing).
* **3 đặc tính bắt buộc phải kiểm tra:**
  1. **Khả năng khái quát hóa (Generalization):** Mô hình xử lý tốt các tình huống, dữ liệu mới chưa từng gặp trong tập huấn luyện.
  2. **Loại lỗi (Error Types):** Phân tích rõ tác động khác nhau của từng loại lỗi (như *False Positive* vs *False Negative*).
  3. **Phân bố lỗi (Error Distribution):** Kiểm tra xem lỗi có bị dồn cục bộ vào một miền con dữ liệu hay một nhóm người dùng cụ thể nào không.

---

### 4. Tổ chức hệ thống và Tích hợp môi trường

#### 4.1. Phối hợp các thành phần hệ thống

Cần cơ chế phối hợp chặt chẽ giữa đội ngũ/thành phần kỹ thuật khi xảy ra thay đổi về:

* Mục tiêu hệ thống.
* Nhóm người dùng mục tiêu.
* Bản chất bài toán.
* Năng lực/mức độ trí thông minh.
* Chi phí vận hành hoặc khi phát sinh hành vi lạm dụng.

#### 4.2. Tích hợp vào môi trường sử dụng (5 yếu tố)

1. **Giám sát tiêu chí thành công:** Thiết lập hệ thống cảnh báo tự động khi chỉ số hiệu năng giảm dưới ngưỡng.
2. **Kiểm tra các tương tác:** Theo dõi liên tục thông qua đo lường từ xa (telemetry).
3. **Cân bằng trải nghiệm:** Cải thiện trải nghiệm hoặc chủ động *giảm mức độ thông minh* (lùi về cơ chế an toàn hơn) ở những tính năng có độ chính xác thấp.
4. **Ghi đè tri thức (Knowledge Override):** Mã hóa quy tắc thủ công để xử lý nhanh các ngữ cảnh phổ biến hoặc lỗi nghiêm trọng trong khi chờ huấn luyện lại mô hình.
5. **Tạo tri thức mới:** Liên tục bổ sung nguồn dữ liệu mới, thử nghiệm đặc trưng (features) mới và thuật toán mới.

---

### 5. Khắc phục lỗi và Duy trì trí thông minh

#### 5.1. 4 nguyên nhân gây lỗi chính

1. **Hệ thống ngừng hoạt động:** Sự cố phần cứng/máy chủ, mạng chậm, lỗi ngoại lệ từ dữ liệu đầu vào bất thường.
2. **Mô hình ngừng hoạt động:** Tệp mô hình bị hỏng, sai phiên bản, không đồng bộ với mã nguồn hoặc môi trường thực thi *(đây là nhóm lỗi rất khó phát hiện nếu không có kiểm tra tự động)*.
3. **Lỗi về vấn đề thông minh:** Dữ liệu huấn luyện không khớp với phân bố thực tế, hoặc phát sinh lỗi khi kết hợp nhiều nguồn tri thức phức tạp.
4. **Suy giảm trí thông minh (Model Degradation / Drift):** Do bài toán mở xuất hiện các ngữ cảnh mới chưa từng có, hoặc ý nghĩa của ngữ cảnh cũ thay đổi theo thời gian.

#### 5.2. 4 cách giảm thiểu sai lầm

1. **Đầu tư vào tri thức:** Tăng cường thu thập dữ liệu theo ngữ cảnh, đầu tư thêm nhân lực chuyên môn và công cụ xử lý.
2. **Cân bằng trải nghiệm:** Hạ bớt mức độ tự động hóa/thông minh để giảm rủi ro cho người dùng.
3. **Điều chỉnh thông số quản lý:** Tinh chỉnh lại các ngưỡng (threshold) quyết định, trọng số ưu tiên.
4. **Ghi đè lỗi:** Áp dụng luật cứng tạm thời để chặn các sai sót nghiêm trọng đã biết.

---

### 6. Các vấn đề đánh đổi (Tradeoffs) — 6 câu hỏi cốt lõi

Khi thiết kế và vận hành, nhóm cần phân tích và trả lời rõ 6 câu hỏi đánh đổi sau cho hệ thống của mình:

1. Chất lượng thông minh mở rộng như thế nào theo chi phí tính toán tại thời điểm chạy?
2. Mức độ thông minh đạt được là bao nhiêu trong một giới hạn bộ nhớ RAM cụ thể?
3. Tần suất cập nhật tri thức (huấn luyện lại/triển khai mới) mỗi tuần là bao nhiêu để cân bằng chi phí và độ mới?
4. Chi phí bỏ ra so với lợi ích mang lại khi bổ sung các mục ngữ cảnh tốn kém là như thế nào?
5. Độ trễ đầu-cuối (end-to-end latency) trên cấu hình phần cứng mục tiêu là bao nhiêu?
6. Sai lầm tồi tệ nhất có thể tác động đến khách hàng là gì và hệ thống chấp nhận mức độ nào?

---

### 7. Vấn đề Đạo đức, An toàn và Chống lạm dụng

* **Nguy cơ bị tấn công và lạm dụng:** Hệ thống học từ dữ liệu thực rất dễ bị **đầu độc dữ liệu (data poisoning)**, đầu độc mô hình hoặc bị kẻ xấu lợi dụng kẽ hở thuật toán.
* **Rủi ro từ chính người xây dựng:** Tác hại gây ra do sự thiếu cẩn trọng, thiên kiến hoặc thiết kế sai lầm từ chính đội ngũ phát triển đôi khi còn lớn hơn tác hại từ kẻ tấn công bên ngoài.
* **3 nhóm nguy cơ cần phân tích kỹ:**
  1. **Hệ thống nhiều người dùng:** Càng đông người dùng, bề mặt tấn công và cơ hội thao túng càng lớn.
  2. **Nội dung do người dùng tạo (User-Generated Content):** Dễ bị thao túng để điều hướng kết quả hiển thị, gợi ý hoặc xếp hạng của hệ thống.
  3. **Sai lầm ở mức hỗ trợ sâu:** Hệ thống can thiệp hoặc tự động quyết định càng sâu vào công việc/đời sống người dùng thì hậu quả khi xảy ra sai lầm càng nghiêm trọng.