package backend.repository;

import backend.model.WishlistItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface WishlistItemRepository extends JpaRepository<WishlistItem, Integer> {
    List<WishlistItem> findByCustomerID(Integer customerID);
    Optional<WishlistItem> findByCustomerIDAndItemID(Integer customerID, String itemID);
}