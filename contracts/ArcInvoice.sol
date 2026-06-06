// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArcInvoice {
    enum Status { Pending, Paid, Cancelled }
    struct Invoice {
        address creator; address payer; string description;
        uint256 amount; Status status; uint256 createdAt; uint256 paidAt;
    }
    Invoice[] public invoices;
    mapping(address => uint256[]) private myInvoices;
    event InvoiceCreated(uint256 indexed id, address creator, address payer, uint256 amount);
    event InvoicePaid(uint256 indexed id, address payer, uint256 amount);
    event InvoiceCancelled(uint256 indexed id);

    function create(address payer, string calldata description, uint256 amount) external {
        require(amount > 0, "Amount required");
        uint256 id = invoices.length;
        invoices.push(Invoice(msg.sender, payer, description, amount, Status.Pending, block.timestamp, 0));
        myInvoices[msg.sender].push(id);
        if (payer != address(0)) myInvoices[payer].push(id);
        emit InvoiceCreated(id, msg.sender, payer, amount);
    }
    function pay(uint256 id) external payable {
        Invoice storage inv = invoices[id];
        require(inv.status == Status.Pending, "Not pending");
        require(msg.value == inv.amount, "Wrong amount");
        inv.status = Status.Paid; inv.paidAt = block.timestamp;
        (bool ok,) = payable(inv.creator).call{value: msg.value}("");
        require(ok, "Transfer failed");
        emit InvoicePaid(id, msg.sender, msg.value);
    }
    function cancel(uint256 id) external {
        Invoice storage inv = invoices[id];
        require(msg.sender == inv.creator, "Not creator");
        require(inv.status == Status.Pending, "Not pending");
        inv.status = Status.Cancelled;
        emit InvoiceCancelled(id);
    }
    function getInvoice(uint256 id) external view returns (Invoice memory) { return invoices[id]; }
    function getMyInvoices(address user) external view returns (uint256[] memory) { return myInvoices[user]; }
    function totalInvoices() external view returns (uint256) { return invoices.length; }
}
