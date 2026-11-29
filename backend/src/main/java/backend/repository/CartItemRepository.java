package backend.repository;

import backend.model.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Integer> {
    List<CartItem> findByCustomerID(Integer customerID);
    Optional<CartItem> findByCustomerIDAndItemID(Integer customerID, String itemID);
    void deleteByCustomerID(Integer customerID);
}