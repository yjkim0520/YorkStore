package backend.controller;

import backend.model.Item;
import backend.model.PO;
import backend.model.POItem;
import backend.repository.CustomerRepository;
import backend.repository.ItemRepository;
import backend.repository.POItemRepository;
import backend.repository.PORepository;
import lombok.Data;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    private final PORepository poRepository;
    private final POItemRepository poItemRepository;
    private final ItemRepository itemRepository;
    private final CustomerRepository customerRepository;

    private final AtomicInteger paymentAttemptCounter = new AtomicInteger(0);

    public OrderController(PORepository poRepository,
                           POItemRepository poItemRepository,
                           ItemRepository itemRepository,
                           CustomerRepository customerRepository) {
        this.poRepository = poRepository;
        this.poItemRepository = poItemRepository;
        this.itemRepository = itemRepository;
        this.customerRepository = customerRepository;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> placeOrder(@RequestBody OrderRequest request) {
        if (request.getCustomerID() == null || !customerRepository.existsById(request.getCustomerID())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Valid customerID is required"));
        }
        if (request.getItems() == null || request.getItems().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Order must contain at least one item"));
        }

        BigDecimal totalAmount = BigDecimal.ZERO;
        List<Item> matchedItems = new ArrayList<>();
        List<Integer> quantitiesToDeduct = new ArrayList<>();
        List<POItem> poItemsToSave = new ArrayList<>();

        for (OrderItemRequest reqItem : request.getItems()) {
            Item dbItem = itemRepository.findById(reqItem.getItemID()).orElse(null);
            if (dbItem == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Item not found: " + reqItem.getItemID()));
            }
            if (reqItem.getQuantity() == null || reqItem.getQuantity() <= 0) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Invalid quantity for item: " + dbItem.getName()));
            }
            if (dbItem.getQuantity() < reqItem.getQuantity()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Insufficient stock for " + dbItem.getName()
                                + " (Available: " + dbItem.getQuantity() + ")"
                ));
            }

            BigDecimal unitPrice = BigDecimal.valueOf(dbItem.getPrice().doubleValue());
            totalAmount = totalAmount.add(unitPrice.multiply(BigDecimal.valueOf(reqItem.getQuantity())));

            matchedItems.add(dbItem);
            quantitiesToDeduct.add(reqItem.getQuantity());

            POItem poItem = new POItem();
            poItem.setItemID(dbItem.getItemID());
            poItem.setQuantity(reqItem.getQuantity());
            poItem.setPriceAtPurchase(unitPrice);
            poItemsToSave.add(poItem);
        }

        int attempt = paymentAttemptCounter.incrementAndGet();
        if (attempt % 3 == 0) {
            return ResponseEntity.status(HttpStatus.PAYMENT_REQUIRED)
                    .body(Map.of("error", "Credit Card Authorization Failed."));
        }

        for (int i = 0; i < matchedItems.size(); i++) {
            Item dbItem = matchedItems.get(i);
            dbItem.setQuantity(dbItem.getQuantity() - quantitiesToDeduct.get(i));
        }

        PO po = new PO();
        po.setCustomerID(request.getCustomerID());
        po.setDateOfPurchase(LocalDateTime.now());
        po.setTotalAmount(totalAmount);
        po.setShippingAddress(request.getShippingAddress());
        po.setStatus("ORDERED");
        PO savedPo = poRepository.save(po);

        for (POItem poItem : poItemsToSave) {
            poItem.setPoID(savedPo.getId());
        }
        List<POItem> savedItems = poItemRepository.saveAll(poItemsToSave);
        itemRepository.saveAll(matchedItems);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Order placed successfully",
                "order", savedPo,
                "items", savedItems
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getOrderSummary(@PathVariable Integer id) {
        return poRepository.findById(id).map(po -> {
            List<POItem> items = poItemRepository.findByPoID(po.getId());
            return ResponseEntity.ok(Map.of(
                    "order", po,
                    "items", items
            ));
        }).orElse(ResponseEntity.notFound().build());
    }

    @Data
    public static class OrderRequest {
        private Integer customerID;
        private String shippingAddress;
        private List<OrderItemRequest> items;
    }

    @Data
    public static class OrderItemRequest {
        private String itemID;
        private Integer quantity;
    }
}