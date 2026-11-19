package backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;
import java.math.BigDecimal;

@Data
@Entity
@Table(name = "Item")
public class Item {

    @Id
    @Column(name = "itemID")
    private String itemID;

    private String name;
    private String description;
    private String category;
    private String brand;
    private Integer quantity;
    private BigDecimal price;

    @Column(name = "imageUrl")
    private String imageUrl;
}