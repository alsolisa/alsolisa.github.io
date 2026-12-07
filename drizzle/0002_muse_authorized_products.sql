CREATE TABLE `muse_product_suppliers` (
	`product_id` text NOT NULL,
	`supplier_id` text NOT NULL,
	PRIMARY KEY(`product_id`, `supplier_id`),
	FOREIGN KEY (`product_id`) REFERENCES `muse_products`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`supplier_id`) REFERENCES `muse_suppliers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `muse_products` ADD `delivery_terms` text;--> statement-breakpoint
ALTER TABLE `muse_products` ADD `after_sales_terms` text;