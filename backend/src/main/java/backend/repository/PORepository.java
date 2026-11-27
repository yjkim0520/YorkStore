package backend.repository;

import backend.model.PO;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PORepository extends JpaRepository<PO, Integer> {
    List<PO> findByCustomerID(Integer customerID);
}