package backend.repository;

import backend.model.Item;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ItemRepository extends JpaRepository<Item, String> {
    List<Item> findByCategoryIgnoreCase(String category);
    List<Item> findByBrandIgnoreCase(String brand);
    List<Item> findByNameContainingIgnoreCase(String keyword);
}