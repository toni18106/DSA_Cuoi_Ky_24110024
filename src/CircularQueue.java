public class CircularQueue {
    private final Customer[] a;
    private int front, rear, size;

    public CircularQueue(int capacity) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity > 0");
        a = new Customer[capacity];
    }
    int capacity(){return a.length;}
    int[] snapshot() {
        int[] ids=new int[Math.min(12,size)];
        for(int i=0;i<ids.length;i++) ids[i]=a[(front+i)%a.length].id;
        return ids;
    }
    int frontIndex() { return front; }
    int rearIndex() { return rear; }
    public boolean isEmpty() { return size == 0; }
    public boolean isFull() { return size == a.length; }
    public int size() { return size; }

    public boolean enqueue(Customer x) {
        if (isFull() || x == null) return false;
        a[rear] = x;
        rear = (rear + 1) % a.length;
        size++;
        return true;
    }

    public Customer dequeue() {
        if (isEmpty()) return null;
        Customer temp = a[front];
        a[front] = null;
        front = (front + 1) % a.length;
        size--;
        return temp;
    }

    public Customer peek() {
        return isEmpty() ? null : a[front];
    }
}
