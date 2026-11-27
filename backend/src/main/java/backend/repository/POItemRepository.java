package backend.repository;

import backend.model.POItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface POItemRepository extends JpaRepository<POItem, Integer> {
    List<POItem> findByPoID(Integer poID);
}