import java.util.Random;

/** Đo cả lô N lần thêm và N lần lấy, so sánh cùng thứ tự phục vụ. */
public class Benchmark {
    static final int[] SIZES = {1000, 2000, 5000, 10000};
    static final int WARMUP = 2;
    static final int TRIALS = 5;

    static long circularQueue(Customer[] input) {
        CircularQueue q = new CircularQueue(input.length);
        long hash = 0;
        for (Customer c : input) {
            q.enqueue(c);
        }
        while (!q.isEmpty()) {
            hash = 31 * hash + q.dequeue().id;
        }
        return hash;
    }

    static long shiftArray(Customer[] input) {
        Customer[] a = input.clone();
        long hash = 0;
        for (int size = a.length; size > 0; size--) {
            hash = 31 * hash + a[0].id;
            // Dời size - 1 phần tử sang trái một ô.
            System.arraycopy(a, 1, a, 0, size - 1);
        }
        return hash;
    }

    static long minHeap(Customer[] input) {
        PriorityHeap heap = new PriorityHeap(input.length);
        long hash = 0;
        for (Customer c : input) {
            heap.enqueue(c);
        }
        while (!heap.isEmpty()) {
            hash = 31 * hash + heap.dequeue().id;
        }
        return hash;
    }

    static boolean less(Customer x, Customer y) {
        if (x.priority != y.priority) {
            return x.priority < y.priority;
        }
        if (x.arrivalTime != y.arrivalTime) {
            return x.arrivalTime < y.arrivalTime;
        }
        return x.id < y.id;
    }

    static long scanArray(Customer[] input) {
        Customer[] a = input.clone();
        long hash = 0;
        for (int size = a.length; size > 0; size--) {
            int best = 0;
            for (int i = 1; i < size; i++) {
                if (less(a[i], a[best])) {
                    best = i;
                }
            }
            hash = 31 * hash + a[best].id;
            a[best] = a[size - 1];
        }
        return hash;
    }

    static long batch(Customer[] input, int method) {
        switch (method) {
            case 0: return circularQueue(input);
            case 1: return shiftArray(input);
            case 2: return minHeap(input);
            case 3: return scanArray(input);
            default: throw new IllegalArgumentException("Unknown method");
        }
    }

    static Customer[] input(int n) {
        Random random = new Random(42);
        Customer[] customers = new Customer[n];
        for (int i = 0; i < n; i++) {
            customers[i] = new Customer(i + 1, i / 5, 1 + random.nextInt(2), 1, 4);
        }
        return customers;
    }

    /** Mỗi dòng: N, mảng vòng, mảng dời, heap, quét mảng (nano giây trung bình). */
    static long[][] measure() {
        long[][] rows = new long[SIZES.length][5];
        for (int i = 0; i < SIZES.length; i++) {
            int n = SIZES[i];
            Customer[] data = input(n);
            long[] total = new long[4];
            long[] checksum = new long[4];

            for (int round = 0; round < WARMUP + TRIALS; round++) {
                for (int j = 0; j < 4; j++) {
                    int method = (round + j) % 4;
                    long start = System.nanoTime();
                    checksum[method] = batch(data, method);
                    long elapsed = System.nanoTime() - start;
                    if (round >= WARMUP) {
                        total[method] += elapsed;
                    }
                }
                if (checksum[0] != checksum[1] || checksum[2] != checksum[3]) {
                    throw new AssertionError("Sai thứ tự phục vụ!");
                }
            }

            rows[i][0] = n;
            for (int j = 0; j < 4; j++) {
                rows[i][j + 1] = total[j] / TRIALS;
            }
        }
        return rows;
    }

}
