package backend.controller;

import backend.model.CartItem;
import backend.model.Item;
import backend.repository.CartItemRepository;
import backend.repository.ItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cart")
@CrossOrigin(origins = "*")
public class CartController {

    private final CartItemRepository cartItemRepository;
    private final ItemRepository itemRepository;

    public CartController(CartItemRepository cartItemRepository, ItemRepository itemRepository) {
        this.cartItemRepository = cartItemRepository;
        this.itemRepository = itemRepository;
    }

    @GetMapping("/{customerId}")
    public List<CartItem> getCart(@PathVariable Integer customerId) {
        return cartItemRepository.findByCustomerID(customerId);
    }

    @PostMapping
    public ResponseEntity<?> addToCart(@RequestBody CartItem request) {
        if (request.getCustomerID() == null || request.getItemID() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "customerID and itemID are required"));
        }
        Item dbItem = itemRepository.findById(request.getItemID()).orElse(null);
        if (dbItem == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Item not found"));
        }

        int addQty = (request.getQuantity() == null || request.getQuantity() <= 0) ? 1 : request.getQuantity();
        CartItem existing = cartItemRepository.findByCustomerIDAndItemID(request.getCustomerID(), request.getItemID()).orElse(null);

        if (existing != null) {
            int newQty = existing.getQuantity() + addQty;
            if (newQty > dbItem.getQuantity()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Exceeds available stock: " + dbItem.getQuantity()));
            }
            existing.setQuantity(newQty);
            return ResponseEntity.ok(cartItemRepository.save(existing));
        }

        if (addQty > dbItem.getQuantity()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Exceeds available stock: " + dbItem.getQuantity()));
        }

        CartItem newItem = new CartItem();
        newItem.setCustomerID(request.getCustomerID());
        newItem.setItemID(request.getItemID());
        newItem.setQuantity(addQty);
        return ResponseEntity.status(HttpStatus.CREATED).body(cartItemRepository.save(newItem));
    }

    @PutMapping("/{customerId}/{itemId}")
    public ResponseEntity<?> updateQuantity(@PathVariable Integer customerId,
                                            @PathVariable String itemId,
                                            @RequestBody Map<String, Integer> body) {
        Integer quantity = body.get("quantity");
        if (quantity == null || quantity <= 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "Valid quantity is required"));
        }

        Item dbItem = itemRepository.findById(itemId).orElse(null);
        if (dbItem == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Item not found"));
        }
        if (quantity > dbItem.getQuantity()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Exceeds available stock: " + dbItem.getQuantity()));
        }

        return cartItemRepository.findByCustomerIDAndItemID(customerId, itemId).map(cartItem -> {
            cartItem.setQuantity(quantity);
            return ResponseEntity.ok((Object) cartItemRepository.save(cartItem));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{customerId}/{itemId}")
    public ResponseEntity<?> removeItem(@PathVariable Integer customerId, @PathVariable String itemId) {
        return cartItemRepository.findByCustomerIDAndItemID(customerId, itemId).map(cartItem -> {
            cartItemRepository.delete(cartItem);
            return ResponseEntity.ok(Map.of("message", "Item removed from cart"));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{customerId}")
    @Transactional
    public ResponseEntity<?> clearCart(@PathVariable Integer customerId) {
        cartItemRepository.deleteByCustomerID(customerId);
        return ResponseEntity.ok(Map.of("message", "Cart cleared"));
    }
}