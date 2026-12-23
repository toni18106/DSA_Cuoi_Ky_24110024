public class TransactionType {
    private static final String[] NAMES = {"Gửi tiền", "Rút tiền", "Chuyển khoản", "Tư vấn"};
    private static final int[] MIN = {3, 2, 5, 10};
    private static final int[] MAX = {6, 5, 10, 20};
    public static String name(int type) { return NAMES[type - 1]; }
    public static int min(int type) { return MIN[type - 1]; }
    public static int max(int type) { return MAX[type - 1]; }
}
