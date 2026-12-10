package backend.controller;

import backend.model.Customer;
import backend.model.Item;
import backend.model.PO;
import backend.model.POItem;
import backend.repository.CustomerRepository;
import backend.repository.ItemRepository;
import backend.repository.POItemRepository;
import backend.repository.PORepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*")
public class AdminController {

    private final ItemRepository itemRepository;
    private final CustomerRepository customerRepository;
    private final PORepository poRepository;
    private final POItemRepository poItemRepository;

    public AdminController(ItemRepository itemRepository,
                           CustomerRepository customerRepository,
                           PORepository poRepository,
                           POItemRepository poItemRepository) {
        this.itemRepository = itemRepository;
        this.customerRepository = customerRepository;
        this.poRepository = poRepository;
        this.poItemRepository = poItemRepository;
    }

    @PostMapping("/items")
    public ResponseEntity<?> addItem(@RequestBody Item item) {
        if (item.getItemID() == null || item.getItemID().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "itemID is required"));
        }
        if (itemRepository.existsById(item.getItemID())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Item ID already exists"));
        }
        item.setCategory(normalizeText(item.getCategory()));
        item.setBrand(normalizeText(item.getBrand()));
        return ResponseEntity.status(HttpStatus.CREATED).body(itemRepository.save(item));
    }

    @PutMapping("/items/{id}")
    public ResponseEntity<Item> updateItem(@PathVariable String id, @RequestBody Item updated) {
        return itemRepository.findById(id).map(existing -> {
            if (updated.getName() != null) existing.setName(updated.getName());
            if (updated.getDescription() != null) existing.setDescription(updated.getDescription());
            if (updated.getCategory() != null) existing.setCategory(normalizeText(updated.getCategory()));
            if (updated.getBrand() != null) existing.setBrand(normalizeText(updated.getBrand()));
            if (updated.getQuantity() != null) existing.setQuantity(updated.getQuantity());
            if (updated.getPrice() != null) existing.setPrice(updated.getPrice());
            if (updated.getImageUrl() != null) existing.setImageUrl(updated.getImageUrl());
            return ResponseEntity.ok(itemRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<?> deleteItem(@PathVariable String id) {
        if (!itemRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        itemRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Item deleted", "itemID", id));
    }

    @GetMapping("/customers")
    public List<Customer> getAllCustomers() {
        return customerRepository.findAll();
    }

    @GetMapping("/orders")
    public List<PO> getAllOrders(
            @RequestParam(required = false) Integer customerId,
            @RequestParam(required = false) String itemId,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {

        List<PO> orders = poRepository.findAll();

        if (customerId != null) {
            orders = orders.stream()
                    .filter(po -> customerId.equals(po.getCustomerID()))
                    .toList();
        }

        if (itemId != null && !itemId.isBlank()) {
            Set<Integer> matchingPoIds = poItemRepository.findAll().stream()
                    .filter(pi -> itemId.equalsIgnoreCase(pi.getItemID()))
                    .map(POItem::getPoID)
                    .collect(Collectors.toSet());
            orders = orders.stream()
                    .filter(po -> matchingPoIds.contains(po.getId()))
                    .toList();
        }

        if (startDate != null && !startDate.isBlank()) {
            LocalDateTime start = LocalDate.parse(startDate).atStartOfDay();
            orders = orders.stream()
                    .filter(po -> po.getDateOfPurchase() != null && !po.getDateOfPurchase().isBefore(start))
                    .toList();
        }

        if (endDate != null && !endDate.isBlank()) {
            LocalDateTime end = LocalDate.parse(endDate).atTime(LocalTime.MAX);
            orders = orders.stream()
                    .filter(po -> po.getDateOfPurchase() != null && !po.getDateOfPurchase().isAfter(end))
                    .toList();
        }

        return orders;
    }

    @GetMapping("/orders/{poId}/items")
    public List<POItem> getOrderItems(@PathVariable Integer poId) {
        return poItemRepository.findByPoID(poId);
    }

    @PutMapping("/orders/{poId}/status")
    public ResponseEntity<?> updateOrderStatus(@PathVariable Integer poId, @RequestBody Map<String, String> body) {
        String newStatus = body.get("status");
        if (newStatus == null || newStatus.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "status is required"));
        }
        return poRepository.findById(poId).map(po -> {
            po.setStatus(newStatus);
            return ResponseEntity.ok(poRepository.save(po));
        }).orElse(ResponseEntity.notFound().build());
    }
    private String normalizeText(String value) {
    if (value == null) return null;
    String trimmed = value.trim();
    if (trimmed.isEmpty()) return trimmed;
    return trimmed.substring(0, 1).toUpperCase() + trimmed.substring(1).toLowerCase();
}
}