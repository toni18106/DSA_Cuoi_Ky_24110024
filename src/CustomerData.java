import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.nio.file.Files;
import java.nio.file.Path;
import java.io.IOException;

public class CustomerData {
    public static Customer[] read(Path path, int duration) throws IOException {
        java.util.ArrayList<Customer> list = new java.util.ArrayList<>();
        HashSet<Integer> ids = new HashSet<>();
        int lineNo = 0;
        for (String raw : Files.readAllLines(path)) {
            lineNo++;
            String line = raw.replace("\uFEFF", "").trim();
            if (line.isEmpty() || line.startsWith("#") || line.toLowerCase().startsWith("id,")) continue;
            try {
                String[] f = line.split(",", -1);
                if (f.length != 5) throw new IllegalArgumentException("Can 5 cot");
                Customer c = new Customer(Integer.parseInt(f[0].trim()), Integer.parseInt(f[1].trim()),
                        Integer.parseInt(f[2].trim()), Integer.parseInt(f[3].trim()),
                        Integer.parseInt(f[4].trim()));
                if (c.arrivalTime >= duration || c.serviceTime > 1440 || !ids.add(c.id))
                    throw new IllegalArgumentException("Gio den, thoi gian phuc vu hoac ID khong hop le");
                if (list.size() >= 10000) throw new IllegalArgumentException("Toi da 10000 khach");
                list.add(c);
            } catch (RuntimeException e) {
                throw new IOException("Dong " + lineNo + ": " + e.getMessage(), e);
            }
        }
        Customer[] a = list.toArray(new Customer[0]);
        Arrays.sort(a, Comparator.comparingInt((Customer c) -> c.arrivalTime).thenComparingInt(c -> c.id));
        // Limit the total workload to keep the minute-by-minute demo responsive.
        long sum = 0;
        for (Customer c : a) sum += c.serviceTime;
        if (sum > 200000) throw new IOException("Tong thoi gian phuc vu vuot 200000 phut");
        return a;
    }
    public static void write(Path path, Customer[] data) throws IOException {
        Files.writeString(path, toCsv(data));
    }

    public static String toCsv(Customer[] data) {
        StringBuilder csv = new StringBuilder("id,arrivalTime,priority,transactionType,serviceTime\n");
        for (Customer c : data) {
            csv.append(c.id).append(',')
               .append(c.arrivalTime).append(',')
               .append(c.priority).append(',')
               .append(c.transactionType).append(',')
               .append(c.serviceTime).append('\n');
        }
        return csv.toString();
    }

    // Tệp có tên riêng để không ghi đè lần sinh trước.
    static Path saveGenerated(Customer[] data, int[] p, int opening, String requestId) throws IOException {
        Path directory = Path.of("data");
        Files.createDirectories(directory);
        // UUID được Java kiểm tra hợp lệ; cùng yêu cầu thử lại dùng cùng tệp.
        String id = java.util.UUID.fromString(requestId).toString();
        Path path = directory.resolve("ngau_nhien_" + data.length + "kh_" + id + ".csv");
        String metadata = "# opening=" + Main.clock(opening)
                + ",closing=" + Main.clock(opening + p[0])
                + ",seed=" + p[6] + ",customers=" + data.length
                + ",priorityPercent=" + p[5] + ",peakWeight=" + p[10]
                + ",peakFrom=" + p[8] + ",peakTo=" + p[9] + "\n";
        Files.writeString(path, metadata + toCsv(data));
        return path;
    }
}
