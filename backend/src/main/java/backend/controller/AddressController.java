package backend.controller;

import backend.model.Address;
import backend.repository.AddressRepository;
import backend.repository.CustomerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/addresses")
@CrossOrigin(origins = "*")
public class AddressController {

    private final AddressRepository addressRepository;
    private final CustomerRepository customerRepository;

    public AddressController(AddressRepository addressRepository, CustomerRepository customerRepository) {
        this.addressRepository = addressRepository;
        this.customerRepository = customerRepository;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Address> getAddress(@PathVariable Integer id) {
        return addressRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Address> createAddress(
            @RequestBody Address address,
            @RequestParam(required = false) Integer customerId) {

        Address saved = addressRepository.save(address);

        if (customerId != null) {
            customerRepository.findById(customerId).ifPresent(customer -> {
                customer.setAddressID(saved.getId());
                customerRepository.save(customer);
            });
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Address> updateAddress(@PathVariable Integer id, @RequestBody Address updated) {
        return addressRepository.findById(id).map(existing -> {
            if (updated.getStreet() != null) existing.setStreet(updated.getStreet());
            if (updated.getProvince() != null) existing.setProvince(updated.getProvince());
            if (updated.getCountry() != null) existing.setCountry(updated.getCountry());
            if (updated.getZip() != null) existing.setZip(updated.getZip());
            if (updated.getPhone() != null) existing.setPhone(updated.getPhone());
            return ResponseEntity.ok(addressRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }
}