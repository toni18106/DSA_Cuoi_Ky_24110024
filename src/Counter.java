public class Counter {
    public final int id;
    public Customer currentCustomer;
    public int finishTime;

    public Counter(int id) { this.id = id; }
    public boolean isFree() { return currentCustomer == null; }
    public void serve(Customer c, int time) {
        if (!isFree() || c == null || time < c.arrivalTime)
            throw new IllegalArgumentException("Khong the phuc vu");
        currentCustomer = c;
        finishTime = time + c.serviceTime;
    }
    public void update(int time) {
        if (!isFree() && time >= finishTime) currentCustomer = null;
    }
}
