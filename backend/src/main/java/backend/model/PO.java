package backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "PO")
public class PO {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    private Integer customerID;
    private LocalDateTime dateOfPurchase;
    private BigDecimal totalAmount;
    private String shippingAddress;
    private String status;
}