package com.yuddy.luoning.dto;

import com.yuddy.luoning.entity.Category;

// {"code": "IT", "label": "Công nghệ thông tin"}
// code: gui len khi loc/luu; label: hien thi. Frontend khong phai tu viet lai danh sach ten.
public record CategoryResponse(String code, String label) {

    public CategoryResponse(Category category) {
        this(category.name(), category.getLabel());
    }
}
