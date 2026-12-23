import java.util.Random;

/** Sinh danh sách khách trước khi mô phỏng. Mọi thời điểm tính từ phút mở cửa. */
public class ArrivalPlan {
    static int between(Random random, int min, int max) {
        if (min < 1 || max < min || max > 1440) {
            throw new IllegalArgumentException("Khoảng thời gian tối thiểu/tối đa không hợp lệ.");
        }
        return min + random.nextInt(max - min + 1);
    }

    /** Phân bố đúng count khách vào các phút, có trọng số trong giờ cao điểm. */
    static int[] distribute(int duration, int count, int start, int stop,
                            int weight, Random random) {
        int[] arrivals = new int[duration];
        if (weight > 1 && (start < 0 || stop <= start || stop > duration)) {
            throw new IllegalArgumentException("Giờ cao điểm phải nằm trong giờ mở cửa.");
        }
        // Mỗi phút cao điểm có weight vé, mỗi phút thường có 1 vé.
        int extraSlots = (weight - 1) * (stop - start);
        int slots = duration + extraSlots;
        int peakSlots = (stop - start) * weight;

        for (int i = 0; i < count; i++) {
            int slot = random.nextInt(slots);
            int minute = slot;

            if (weight > 1 && slot >= start) {
                if (slot < start + peakSlots) {
                    minute = start + (slot - start) / weight;
                } else {
                    minute = slot - extraSlots;
                }
            }
            arrivals[minute]++;
        }
        return arrivals;
    }

    /** Sinh các thuộc tính của một khách hàng. */
    static Customer createCustomer(int id, int minute, int percent,
                                   int[] min, int[] max, Random random) {
        int priority = 3;
        if (random.nextInt(100) < percent) {
            priority = 1 + random.nextInt(2);
        }
        int type = 1 + random.nextInt(4);
        int service = between(random, min[type - 1], max[type - 1]);
        return new Customer(id, minute, priority, type, service);
    }

    static Customer[] generate(int[] p) {
        // Chuyển tham số giao diện thành các biến có tên dễ hiểu.
        int[] min = {p[11], p[13], p[15], p[17]};
        int[] max = {p[12], p[14], p[16], p[18]};
        return generate(p[0], p[7], p[5], p[8], p[9], p[10], p[6], min, max);
    }

    static Customer[] generate(int duration, int count, int percent,
                               int start, int stop, int weight, int seed,
                               int[] min, int[] max) {
        if (duration < 1 || duration > 1440 || percent < 0 || percent > 100
                || count < 1 || count > 10000 || weight < 1 || weight > 20) {
            throw new IllegalArgumentException("Thông số sinh khách vượt giới hạn.");
        }

        Random random = new Random(seed);
        int[] arrivals = distribute(duration, count, start, stop, weight, random);
        Customer[] result = new Customer[count];
        int n = 0;

        for (int t = 0; t < duration; t++) {
            for (int i = 0; i < arrivals[t]; i++) {
                result[n] = createCustomer(n + 1, t, percent, min, max, random);
                n++;
            }
        }
        return result;
    }
}
