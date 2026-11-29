package backend.controller;

import backend.model.WishlistItem;
import backend.repository.ItemRepository;
import backend.repository.WishlistItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/wishlist")
@CrossOrigin(origins = "*")
public class WishlistController {

    private final WishlistItemRepository wishlistItemRepository;
    private final ItemRepository itemRepository;

    public WishlistController(WishlistItemRepository wishlistItemRepository, ItemRepository itemRepository) {
        this.wishlistItemRepository = wishlistItemRepository;
        this.itemRepository = itemRepository;
    }

    @GetMapping("/{customerId}")
    public List<WishlistItem> getWishlist(@PathVariable Integer customerId) {
        return wishlistItemRepository.findByCustomerID(customerId);
    }

    @PostMapping
    public ResponseEntity<?> addToWishlist(@RequestBody WishlistItem request) {
        if (request.getCustomerID() == null || request.getItemID() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "customerID and itemID are required"));
        }
        if (!itemRepository.existsById(request.getItemID())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Item not found"));
        }

        WishlistItem existing = wishlistItemRepository
                .findByCustomerIDAndItemID(request.getCustomerID(), request.getItemID())
                .orElse(null);
        if (existing != null) {
            return ResponseEntity.ok(existing);
        }

        WishlistItem saved = wishlistItemRepository.save(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{customerId}/{itemId}")
    public ResponseEntity<?> removeFromWishlist(@PathVariable Integer customerId, @PathVariable String itemId) {
        return wishlistItemRepository.findByCustomerIDAndItemID(customerId, itemId).map(item -> {
            wishlistItemRepository.delete(item);
            return ResponseEntity.ok(Map.of("message", "Item removed from wishlist"));
        }).orElse(ResponseEntity.notFound().build());
    }
}