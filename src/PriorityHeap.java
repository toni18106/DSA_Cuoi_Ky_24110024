public class PriorityHeap {
    private final Customer[] a;
    private int size;

    public PriorityHeap(int capacity) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity > 0");
        a = new Customer[capacity];
    }
    public int size() { return size; }
    int[] snapshot() {
        int[] ids=new int[Math.min(15,size)];
        for(int i=0;i<ids.length;i++) ids[i]=a[i].id;
        return ids;
    }
    public boolean isEmpty() { return size == 0; }
    public boolean isFull() { return size == a.length; }

    // Priority 1 before 2; equal priority: earlier arrival, then smaller ID.
    private boolean less(Customer x, Customer y) {
        if (x.priority != y.priority) return x.priority < y.priority;
        if (x.arrivalTime != y.arrivalTime) return x.arrivalTime < y.arrivalTime;
        return x.id < y.id;
    }

    private void swap(int i, int j) {
        Customer temp = a[i];
        a[i] = a[j];
        a[j] = temp;
    }

    private void siftUp(int i) {
        while (i > 0) {
            int parent = (i - 1) / 2;
            if (!less(a[i], a[parent])) break;
            swap(i, parent);
            i = parent;
        }
    }

    private void siftDown(int i) {
        while (2 * i + 1 < size) {
            int left = 2 * i + 1;
            int right = left + 1;
            int smallest = left;
            if (right < size && less(a[right], a[left])) smallest = right;
            if (!less(a[smallest], a[i])) break;
            swap(i, smallest);
            i = smallest;
        }
    }

    public boolean enqueue(Customer x) {
        if (x == null || !x.isPriority() || isFull()) return false;
        a[size] = x;
        size++;
        siftUp(size - 1);
        return true;
    }

    public Customer dequeue() {
        if (isEmpty()) return null;
        Customer root = a[0];
        size--;
        a[0] = a[size];
        a[size] = null;
        if (size > 0) siftDown(0);
        return root;
    }

    public Customer peek() { return isEmpty() ? null : a[0]; }
}
