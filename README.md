# DK BANK — Đồ án Cấu trúc dữ liệu và Giải thuật

- **Tên nhóm:** DK BANK (nhóm 1 thành viên)
- **Đề tài 05:** Mô phỏng hàng đợi giao dịch ngân hàng
- **Thành viên:** Nguyễn Duy Khang — MSSV 24110024
- **GVHD:** ThS. Lê Quang Thái

## 1. Giới thiệu

Mô phỏng một ngày giao dịch có nhiều quầy, khách đến ngẫu nhiên, khách thường và khách ưu tiên. Hàng thường dùng CircularQueue (mảng vòng cố định, FIFO), hàng ưu tiên dùng Min-Heap tự cài. Chương trình thống kê thời gian chờ trung bình, chờ lâu nhất, hàng đợi theo giờ và tìm số quầy cố định nhỏ nhất sao cho chờ trung bình < 10 phút.

## 2. Chạy trên Windows

Cài JDK và thêm vào PATH (JDK 17 trở lên; sinh viên đo bằng Java 17.0.14, bản V13 được kiểm tra bằng Java 21). Giải nén, mở thư mục DK_BANK.

- **RUN.bat:** biên dịch toàn bộ Java trong src vào bin, khởi động máy chủ và mở giao diện trên trình duyệt. Nếu không tự mở, truy cập địa chỉ được in trên cửa sổ lệnh. Giữ cửa sổ này mở khi sử dụng.
- **THUC_NGHIEM.bat:** biên dịch và đo tốc độ 4 cách cài đặt, hiển thị ms, tỷ số nhanh/chậm và lưu kết quả txt trong evidence. Không cần chạy RUN trước.
- Chỉ đo thực nghiệm bằng THUC_NGHIEM.bat. Mỗi lần đo: 2 lượt khởi động, 5 lượt đo lấy trung bình, N = 1000, 2000, 5000, 10000, seed 42.

## 3. Thiết lập và dữ liệu

Giờ mở/đóng cửa do người dùng chọn trong cùng ngày, mặc định 08:00–17:00. Ví dụ 07:30–12:05 tương ứng 275 phút nhận khách. Sau khi đóng cửa vẫn phục vụ toàn bộ khách đã tới. Tốc độ phát cố định: một giây ngoài đời tương ứng một phút mô phỏng. Kéo thanh thời gian để tạm dừng và xem ngay trạng thái tại phút bất kỳ, không sinh lại dữ liệu; chạy phân tích dùng vòng lặp Java, không phải chờ thực tế.

- Mẫu bình thường: 100 khách; cao điểm: 150 khách; tải cao: 450 khách (kịch bản stress, không phải số liệu ngân hàng thật).
- Chọn tổng số khách N, tỷ lệ ưu tiên, seed và giờ cao điểm/trọng số. Chỉ dùng một cách sinh: phân bố đúng N khách vào các phút trong giờ nhận khách.
- Phạm vi thử số quầy: mặc định 1–20, có thể chọn 1 đến 100. Java thử từng số quầy, tìm mức nhỏ nhất đạt chờ TB < 10 phút trong phạm vi; nếu không đạt thì thông báo chưa đạt. Để tìm tối thiểu toàn cục, bắt đầu từ 1.
- Khi bấm chạy với nguồn Ngẫu nhiên, danh sách khách được tạo và ghi vào `data/ngau_nhien_...csv`. Mỗi lần lưu tên khác nhau. File ghi kèm giờ mở/đóng, seed và thông số; mở lại từ Thiết lập → Mở file CSV để dùng đúng dữ liệu đó.
- CSV chứa 5 cột `id,arrivalTime,priority,transactionType,serviceTime`. Giờ đến là số phút tính từ giờ mở cửa (không phải giây), priority 1/2/3 (3 là thường), transactionType 1/2/3/4 tương ứng gửi tiền/rút tiền/chuyển khoản/tư vấn. Thời gian phục vụ là phút.
- Có sẵn `data/mau_100.csv`, `mau_150.csv`, `mau_450.csv`, `mau_100_0730_1205.csv` và mẫu nhỏ để kiểm tra tay. Cùng dữ liệu, cùng số quầy/chính sách sẽ cho cùng kết quả.

## 4. Cấu trúc thư mục

```
DK_BANK/
  RUN.bat
  THUC_NGHIEM.bat
  README.md
  src/       # Mã nguồn Java
  bin/       # File .class được biên dịch lại khi chạy
  web/       # HTML, CSS, JavaScript; sử dụng Java qua máy chủ cục bộ
  data/      # CSV mẫu và CSV tự sinh
  evidence/  # Minh chứng đo và sơ đồ trạng thái
  report/    # Báo cáo Word
```

## 5. Các lớp và hàm trọng tâm:

| Lớp | Hàm chính và nhiệm vụ |
| --- | --- |
| Customer | Lưu ID, phút đến, ưu tiên, giao dịch, phút phục vụ; isPriority phân loại khách. |
| ArrivalPlan | distribute phân bố số khách mỗi phút theo trọng số; createCustomer sinh thuộc tính; generate tạo danh sách. |
| CustomerData | read đọc CSV; toCsv chuyển danh sách thành CSV; saveGenerated lưu CSV có metadata. |
| CircularQueue | enqueue thêm ở rear; dequeue lấy ở front; peek xem đầu; isFull/isEmpty kiểm tra size; modulo giúp quay vòng. Thêm/lấy O(1). |
| PriorityHeap | less so sánh mức ưu tiên, giờ đến, ID; swap đổi chỗ; siftUp/siftDown duy trì Heap; enqueue/dequeue O(log n), peek O(1). |
| Counter | serve phục vụ khách, update giải phóng quầy khi hoàn tất, isFree kiểm tra quầy rảnh. |
| BankSimulation | simulate chạy từng phút với số quầy cố định: giải phóng quầy → nhận khách → gọi khách ưu tiên trước → ghi thống kê. |
| CounterOptimizer | search thử số quầy từ L đến M, lấy mức đầu tiên đạt mục tiêu. |
| Benchmark | measure đo bốn phương án bằng System.nanoTime(), kiểm tra thứ tự nội bộ và trung bình 5 lượt. |
| ThucNghiemSoSanh | report tạo bảng thời gian và tỷ lệ; save lưu minh chứng; main chạy bộ đo. |
| Main | main mở máy chủ; simulate nhận thông số/dữ liệu từ giao diện, gọi CounterOptimizer.search và trả kết quả Java. |
| TransactionType | Định nghĩa 4 loại giao dịch và thời gian mặc định. |


