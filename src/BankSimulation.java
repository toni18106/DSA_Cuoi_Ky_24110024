public class BankSimulation {
    public static class Visit {
        public final Customer customer;
        public final int counter, start, finish, wait;
        Visit(Customer c, int counter, int start, int finish) {
            customer = c;
            this.counter = counter;
            this.start = start;
            this.finish = finish;
            wait = start - c.arrivalTime;
        }
    }

    public static class Result {
        public final int counters, customers, duration;
        public int completed, maxWait, maxQueue, finishTime, priorityCount, normalCount;
        public long totalWait, priorityWait, normalWait;
        public final long[] hourlySum, waitByHour;
        public final int[] arrivals;
        public final int[] hourlyMax, hourlySamples, hourlyEnd, minuteQueue, minutePriority, minuteNormal;
        public final long[] busyMinutes;
        public final Visit[] visits;
        Result(int k, int n, int duration, boolean detail) {
            counters = k;
            customers = n;
            this.duration = duration;
            int hours = (duration + 59) / 60;
            hourlySum = new long[hours];
            waitByHour = new long[hours];
            arrivals = new int[hours];
            hourlyMax = new int[hours];
            hourlySamples = new int[hours];
            hourlyEnd = new int[hours];
            minuteQueue = detail ? new int[duration] : null;
            minutePriority = detail ? new int[duration] : null;
            minuteNormal = detail ? new int[duration] : null;
            visits = detail ? new Visit[n] : null;
            busyMinutes = new long[k];
        }
        public double averageWait() { return customers == 0 ? Double.NaN : (double) totalWait / customers; }
        public double priorityAverage() { return priorityCount == 0 ? Double.NaN : (double) priorityWait / priorityCount; }
        public double normalAverage() { return normalCount == 0 ? Double.NaN : (double) normalWait / normalCount; }
        public boolean meetsTarget() { return customers > 0 && totalWait < 10L * customers; }
        public double hourlyAverage(int hour) { return (double) hourlySum[hour] / hourlySamples[hour]; }
    }

    public static Result simulate(Customer[] data, int duration, int k, boolean detail) {
        if (data == null || duration < 1 || k < 0 || (k == 0 && data.length > 0)) {
            throw new IllegalArgumentException("Tham so khong hop le");
        }
        for (int i = 0; i < data.length; i++) {
            Customer c = data[i];
            if (c == null || c.arrivalTime >= duration || (i > 0 && data[i-1].arrivalTime > c.arrivalTime))
                throw new IllegalArgumentException("Du lieu phai sap theo gio den, trong ngay");
        }

        int n = data.length;
        CircularQueue normal = new CircularQueue(Math.max(1, n));
        PriorityHeap priority = new PriorityHeap(Math.max(1, n));
        Counter[] counters = new Counter[k];
        for (int i = 0; i < k; i++) counters[i] = new Counter(i + 1);

        Result r = new Result(k, n, duration, detail);
        int next = 0;
        int time = 0;
        // Chạy đến hết giờ mở cửa và phục vụ xong toàn bộ khách.
        while (time < duration || r.completed < n) {
            // Bước 1: giải phóng quầy đã xong.
            for (int i = 0; i < k; i++) {
                Counter q = counters[i];
                if (!q.isFree() && time >= q.finishTime) {
                    q.update(time);
                    r.completed++;
                    r.finishTime = time;
                }
            }

            // Bước 2: nhận khách đến đúng phút hiện tại.
            while (next < n && data[next].arrivalTime == time) {
                Customer c = data[next];
                if (c.isPriority()) priority.enqueue(c);
                else normal.enqueue(c);
                next++;
            }

            // Bước 3: gọi khách vào quầy rảnh.
            for (int i = 0; i < k; i++) {
                if (counters[i].isFree()) {
                    Customer c = null;
                    if (!priority.isEmpty()) c = priority.dequeue();
                    else if (!normal.isEmpty()) c = normal.dequeue();
                    if (c != null) {
                        counters[i].serve(c, time);
                        recordVisit(r, c, counters[i], time);
                    }
                }
            }

            // Bước 4: ghi độ dài hàng đợi, rồi sang phút tiếp theo.
            recordQueue(r, normal.size(), priority.size(), time);
            time++;
        }
        return r;
    }

    // Thống kê khi một khách bắt đầu giao dịch.
    static void recordVisit(Result r, Customer c, Counter q, int time) {
        int wait = time - c.arrivalTime;
        int hour = c.arrivalTime / 60;
        int served = r.normalCount + r.priorityCount;
        r.totalWait += wait;
        r.maxWait = Math.max(r.maxWait, wait);
        r.arrivals[hour]++;
        r.waitByHour[hour] += wait;
        if (c.isPriority()) {
            r.priorityCount++;
            r.priorityWait += wait;
        } else {
            r.normalCount++;
            r.normalWait += wait;
        }
        r.busyMinutes[q.id - 1] += c.serviceTime;
        if (r.visits != null)
            r.visits[served] = new Visit(c, q.id, time, q.finishTime);
    }

    // Thống kê số khách còn chờ sau khi điều phối.
    static void recordQueue(Result r, int normal, int priority, int time) {
        int queue = normal + priority;
        r.maxQueue = Math.max(r.maxQueue, queue);
        if (time >= r.duration) return;
        int hour = time / 60;
        r.hourlySum[hour] += queue;
        r.hourlySamples[hour]++;
        r.hourlyMax[hour] = Math.max(r.hourlyMax[hour], queue);
        r.hourlyEnd[hour] = queue;
        if (r.minuteQueue != null) {
            r.minuteQueue[time] = queue;
            r.minuteNormal[time] = normal;
            r.minutePriority[time] = priority;
        }
    }
}
