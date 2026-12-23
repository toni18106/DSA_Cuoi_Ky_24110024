public class CounterOptimizer {
    public static class SearchResult {
        public final BankSimulation.Result[] trials;
        public final int minimum;
        public final int start;

        SearchResult(BankSimulation.Result[] trials, int minimum, int start) {
            this.trials = trials;
            this.minimum = minimum;
            this.start = start;
        }
    }

    // Mỗi lần thử đều sử dụng cùng một danh sách khách.
    public static SearchResult search(Customer[] data, int duration, int start, int maxCounters) {
        if (start < 1 || maxCounters < start || maxCounters > 100) {
            throw new IllegalArgumentException("Phạm vi số quầy phải từ 1 đến 100.");
        }
        BankSimulation.Result[] trials = new BankSimulation.Result[maxCounters - start + 1];
        int minimum = -1;

        for (int k = start; k <= maxCounters; k++) {
            BankSimulation.Result result = BankSimulation.simulate(data, duration, k, false);
            trials[k - start] = result;
            // Chỉ ghi nhận lần đầu đạt; tiếp tục để hiển thị bảng so sánh.
            if (minimum == -1 && result.meetsTarget()) {
                minimum = k;
            }
        }
        return new SearchResult(trials, minimum, start);
    }
}
