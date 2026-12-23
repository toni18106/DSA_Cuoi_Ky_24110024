import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/** Đo và ghi minh chứng bằng THUC_NGHIEM.bat. */
public class ThucNghiemSoSanh {
    static double ms(long ns) {
        return ns / 1_000_000.0;
    }

    static double ratio(long slow, long fast) {
        return fast == 0 ? Double.NaN : (double) slow / fast;
    }

    static String report(long[][] rows) {
        StringBuilder out = new StringBuilder();
        out.append("DK BANK - THỰC NGHIỆM CẤU TRÚC DỮ LIỆU\n");
        out.append("Hệ điều hành: ").append(System.getProperty("os.name")).append('\n');
        out.append("CPU / Luồng: ").append(Runtime.getRuntime().availableProcessors()).append('\n');
        out.append("JVM Heap tối đa (MB): ").append(Runtime.getRuntime().maxMemory() / 1048576).append('\n');
        out.append("Java: ").append(System.getProperty("java.version")).append('\n');
        out.append("Seed = 42; 2 lượt khởi động; trung bình 5 lượt đo.\n");
        out.append("Bảng 1 và 2: thêm N khách và lấy N khách. Đơn vị: ms.\n");
        out.append("Tỷ số > 1 nghĩa là cấu trúc tự cài đặt nhanh hơn phương án đối chứng.\n");

        out.append("\n1. HÀNG ĐỢI BẰNG MẢNG DỜI PHẦN TỬ O(n) SO VỚI HÀNG ĐỢI VÒNG O(1)\n");
        out.append(String.format("%-8s | %18s | %18s | %12s%n",
                "N", "Mảng dời (ms)", "Mảng vòng (ms)", "Tỷ số (lần)"));
        for (long[] row : rows) {
            out.append(String.format(Locale.US, "%-8d | %18.3f | %18.3f | %12.1f%n",
                    row[0], ms(row[2]), ms(row[1]), ratio(row[2], row[1])));
        }

        out.append("\n2. MẢNG KHÔNG SẮP XẾP O(n) SO VỚI MIN-HEAP O(log n)\n");
        out.append(String.format("%-8s | %20s | %18s | %12s%n",
                "N", "Quét mảng (ms)", "Min-Heap (ms)", "Tỷ số (lần)"));
        for (long[] row : rows) {
            out.append(String.format(Locale.US, "%-8d | %20.3f | %18.3f | %12.1f%n",
                    row[0], ms(row[4]), ms(row[3]), ratio(row[4], row[3])));
        }
        out.append("Lưu ý: O(n), O(log n), O(1) là chi phí mỗi thao tác lấy/tìm.\n");
        out.append("Thời gian và tỷ số thực nghiệm thay đổi theo máy và lần đo.\n");
        return out.toString();
    }

    static Path save(String report) throws Exception {
        Path directory = Path.of("evidence");
        Files.createDirectories(directory);
        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss_SSS"));
        Path file = Files.createTempFile(directory, "thuc_nghiem_" + timestamp + "_", ".txt");
        Files.writeString(file, report, StandardCharsets.UTF_8);
        return file;
    }

    public static void main(String[] args) throws Exception {
        long[][] rows = Benchmark.measure();
        String result = report(rows);

        // Xuất UTF-8 rõ ràng để Java 17 hiển thị tiếng Việt trên CMD mã trang 65001.
        PrintStream console = new PrintStream(System.out, true, StandardCharsets.UTF_8);
        console.println(result);
        console.println("Đã lưu minh chứng: " + save(result).toAbsolutePath());
    }
}
