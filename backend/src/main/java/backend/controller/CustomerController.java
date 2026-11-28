package backend.controller;

import backend.model.Customer;
import backend.model.PO;
import backend.repository.CustomerRepository;
import backend.repository.PORepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/customers")
@CrossOrigin(origins = "*")
public class CustomerController {

    private final CustomerRepository customerRepository;
    private final PORepository poRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public CustomerController(CustomerRepository customerRepository, PORepository poRepository) {
        this.customerRepository = customerRepository;
        this.poRepository = poRepository;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Customer> getCustomer(@PathVariable Integer id) {
        return customerRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateCustomer(@PathVariable Integer id, @RequestBody Customer updated) {
        return customerRepository.findById(id).map(existing -> {
            if (updated.getFirstName() != null) existing.setFirstName(updated.getFirstName());
            if (updated.getLastName() != null) existing.setLastName(updated.getLastName());
            if (updated.getCreditCard() != null) existing.setCreditCard(updated.getCreditCard());
            if (updated.getAddressID() != null) existing.setAddressID(updated.getAddressID());
            if (updated.getPassword() != null && !updated.getPassword().isBlank()) {
                existing.setPassword(passwordEncoder.encode(updated.getPassword()));
            }
            return ResponseEntity.ok(customerRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/orders")
    public ResponseEntity<?> getCustomerOrders(@PathVariable Integer id) {
        if (!customerRepository.existsById(id)) {
            return ResponseEntity.status(404).body(Map.of("error", "Customer not found"));
        }
        List<PO> orders = poRepository.findByCustomerID(id);
        return ResponseEntity.ok(orders);
    }
}