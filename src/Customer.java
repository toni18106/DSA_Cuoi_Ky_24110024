public class Customer {
    public final int id, arrivalTime, priority, transactionType, serviceTime;

    public Customer(int id, int arrivalTime, int priority, int transactionType, int serviceTime) {
        if (id <= 0 || arrivalTime < 0 || priority < 1 || priority > 3
                || transactionType < 1 || transactionType > 4 || serviceTime <= 0)
            throw new IllegalArgumentException("Thong tin khach khong hop le");
        this.id = id;
        this.arrivalTime = arrivalTime;
        this.priority = priority;
        this.transactionType = transactionType;
        this.serviceTime = serviceTime;
    }

    public boolean isPriority() { return priority < 3; }
}
