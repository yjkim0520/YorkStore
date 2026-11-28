package backend.repository;

import backend.model.Item;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ItemRepository extends JpaRepository<Item, String> {
    List<Item> findByCategoryIgnoreCase(String category, Sort sort);
    List<Item> findByBrandIgnoreCase(String brand, Sort sort);
    List<Item> findByNameContainingIgnoreCase(String keyword, Sort sort);
}