import com.sun.net.httpserver.*;
import java.net.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.awt.Desktop;

public class Main {
    public static void main(String[] args) throws Exception {
        if (args.length > 0 && "--cli".equals(args[0])) {
            runCli(args.length > 1 ? args[1] : "data/day.csv", args.length > 2 ? Integer.parseInt(args[2]) : 540,
                   args.length > 3 ? Integer.parseInt(args[3]) : 100,
                   args.length > 4 ? parseClock(args[4]) : 480,
                   args.length > 5 ? Integer.parseInt(args[5]) : 1);
            return;
        }
        Path web = Path.of("web");
        if (!Files.exists(web.resolve("index.html"))) web = Path.of("../web");
        if (!Files.exists(web.resolve("index.html"))) throw new Exception("Open DK_BANK as working folder");
        HttpServer server;
        try { server=HttpServer.create(new InetSocketAddress("127.0.0.1", 18765),0); }
        catch (BindException busy) { server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0); }
        server.setExecutor(java.util.concurrent.Executors.newFixedThreadPool(3));
        for (String file : new String[]{"index.html","style.css","app.js"}) {
            byte[] bytes = Files.readAllBytes(web.resolve(file));
            String type = file.endsWith("html") ? "text/html" : file.endsWith("css") ? "text/css" : "text/javascript";
            server.createContext(file.equals("index.html") ? "/" : "/" + file, e -> send(e,200,type,bytes));
        }
        server.createContext("/simulate", Main::simulate);
        server.createContext("/health", e -> send(e, 200, "text/plain", "DK BANK V16".getBytes(StandardCharsets.UTF_8)));
        server.start();
        URI url = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/");
        System.out.println("DK BANK V16 - Java server is running.");
        System.out.println("Open browser: " + url + "   (Keep this window open; Ctrl+C to stop)");
        try { if (Desktop.isDesktopSupported()) Desktop.getDesktop().browse(url); }
        catch (Exception ignored) { System.out.println("Open the link above manually."); }
    }

    static void runCli(String csvPath, int duration, int maxCounters, int opening, int start) throws Exception {
        Customer[] data = CustomerData.read(Path.of(csvPath), duration);
        var search = CounterOptimizer.search(data, duration, start, maxCounters);
        System.out.println("=== DK BANK - DEMO CLI ===");
        System.out.printf("Du lieu: %s (%d khach, thoi luong %d phut)%n", csvPath, data.length, duration);
        System.out.printf("So quay toi thieu (< 10 phut): %s%n", search.minimum > 0 ? search.minimum + " quay" : "Chua dat trong " + start + ".." + maxCounters);
        System.out.println("\n--- Bang so sanh so quay co dinh ---");
        System.out.printf("%-8s %-14s %-14s %-12s%n", "So quay", "Cho TB (phut)", "Lau nhat", "Dat < 10p");
        for (var t : search.trials) {
            String mark = t.counters == search.minimum ? " <-- TOI THIEU" : "";
            System.out.printf("%-8d %-14.2f %-14d %-12s%s%n", t.counters, t.averageWait(), t.maxWait, t.meetsTarget() ? "Dat" : "Chua dat", mark);
        }
        if (search.minimum > 0) {
            var best = search.trials[search.minimum - start];
            System.out.printf("%n--- Thong ke theo gio (%d quay co dinh) ---%n", search.minimum);
            System.out.printf("%-12s %-10s %-14s %-12s %-10s%n", "Khung gio", "Luot den", "Cho TB (phut)", "Hang TB", "Dinh");
            for (int h = 0; h < best.arrivals.length; h++) {
                double avgW = best.arrivals[h] == 0 ? 0.0 : (double) best.waitByHour[h] / best.arrivals[h];
                System.out.printf("%s-%s  %-10d %-14.2f %-12.2f %-10d%n",
                    clock(opening + h * 60), clock(opening + Math.min(duration, (h + 1) * 60)), best.arrivals[h], avgW, best.hourlyAverage(h), best.hourlyMax[h]);
            }

        }
    }

    static int parseClock(String clock) {
        return java.time.LocalTime.parse(clock).getHour() * 60
                + java.time.LocalTime.parse(clock).getMinute();
    }

    static String clock(int minute) {
        int day = minute / 1440;
        int hh = (minute % 1440) / 60;
        int mm = minute % 60;
        return String.format("%02d:%02d", hh, mm) + (day > 0 ? "+" + day + "d" : "");
    }

    static void send(HttpExchange e,int status,String type,byte[] bytes) throws java.io.IOException {
        e.getResponseHeaders().set("Cache-Control","no-store");
        e.getResponseHeaders().set("Connection","close");
        e.getResponseHeaders().set("Content-Type",type+"; charset=utf-8");
        e.sendResponseHeaders(status,bytes.length);
        try(var out=e.getResponseBody()){out.write(bytes);}
    }

    static void simulate(HttpExchange e) throws java.io.IOException {
        try {
            if (!"POST".equals(e.getRequestMethod())
                    || !"1".equals(e.getRequestHeaders().getFirst("X-Bank"))) {
                throw new IllegalArgumentException("Yêu cầu không hợp lệ.");
            }
            byte[] body = e.getRequestBody().readNBytes(1000001);
            if (body.length > 1000000) {
                throw new IllegalArgumentException("CSV vượt 1 MB.");
            }
            String[] parts = new String(body, StandardCharsets.UTF_8).split("\n", 2);
            String[] fields = parts[0].split(",");
            if (fields.length != 19) {
                throw new IllegalArgumentException("Giao diện cũ. Hãy mở đúng RUN.bat của V16 và tải lại trang.");
            }
            int[] p = Arrays.stream(fields).mapToInt(Integer::parseInt).toArray();
            int duration = p[0];
            int opening = Integer.parseInt(e.getRequestHeaders().getFirst("X-Bank-Opening"));
            if (duration < 1 || opening < 0 || opening + duration > 1439) {
                throw new IllegalArgumentException("Giờ nhận khách không hợp lệ.");
            }

            // 1. Chuẩn bị đúng một danh sách khách: CSV, nhập tay hoặc ngẫu nhiên.
            Customer[] data;
            if (parts.length == 2) {
                Path path = Files.createTempFile("bank", ".csv");
                try {
                    Files.writeString(path, parts[1]);
                    data = CustomerData.read(path, duration);
                } finally {
                    Files.deleteIfExists(path);
                }
            } else {
                data = ArrivalPlan.generate(p);
            }
            long workload = 0;
            for (Customer c : data) {
                workload += c.serviceTime;
            }
            if (workload > 200000) {
                throw new IllegalArgumentException("Tổng thời gian phục vụ vượt 200.000 phút.");
            }

            // 2. Thử lần lượt từng số quầy trong phạm vi đã chọn.
            CounterOptimizer.SearchResult search =
                    CounterOptimizer.search(data, duration, p[1], p[2]);
            // 3. Cố định số quầy tối thiểu trong suốt ngày.
            // Nếu chưa đạt, mô phỏng với số quầy tối đa đã thử; ngày rỗng không mở quầy.
            int counters = data.length == 0 ? 0 : (search.minimum > 0 ? search.minimum : p[2]);
            BankSimulation.Result result = BankSimulation.simulate(data, duration, counters, true);

            // 4. Ghi dữ liệu đã sinh vào data (cùng ID khi thử lại kết nối).
            String savedFile = "";
            if (parts.length == 1 && "1".equals(e.getRequestHeaders().getFirst("X-Bank-Save"))) {
                String requestId = e.getRequestHeaders().getFirst("X-Bank-Request");
                if (requestId == null) {
                    requestId = java.util.UUID.randomUUID().toString();
                }
                Path saved = CustomerData.saveGenerated(data, p, opening, requestId);
                savedFile = "data/" + saved.getFileName();
            }

            String json = toJson(search, result, savedFile);
            send(e, 200, "application/json", json.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            System.err.println("Simulation error: " + ex);
            send(e, 400, "text/plain", String.valueOf(ex.getMessage()).getBytes(StandardCharsets.UTF_8));
        }
    }

    // Đóng gói các kết quả Java để giao diện vẽ lại, không mô phỏng lần hai.
    static String toJson(CounterOptimizer.SearchResult search,
                         BankSimulation.Result r, String savedFile) {
        StringBuilder b = new StringBuilder("{");
        b.append("\"savedFile\":\"").append(savedFile).append("\",");
        b.append("\"initial\":").append(r.counters).append(",");
        b.append("\"min\":").append(search.minimum).append(",");
        b.append("\"queue\":").append(Arrays.toString(r.minuteQueue)).append(",");
        b.append("\"visits\":[");
        for (int i = 0; i < r.visits.length; i++) {
            if (i > 0) b.append(",");
            BankSimulation.Visit v = r.visits[i];
            Customer c = v.customer;
            b.append(Arrays.toString(new int[]{c.id,c.arrivalTime,c.priority,c.transactionType,
                    c.serviceTime,v.counter,v.start,v.finish,v.wait}));
        }
        b.append("],\"trials\":[");
        for (int i = 0; i < search.trials.length; i++) {
            if (i > 0) b.append(",");
            BankSimulation.Result t = search.trials[i];
            b.append("[").append(t.counters).append(",").append(t.totalWait).append(",")
                    .append(t.maxWait).append(",").append(t.meetsTarget()).append("]");
        }
        b.append("]}");
        return b.toString();
    }
}
