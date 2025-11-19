// Key ที่ใช้ในการเก็บข้อมูลใน Local Storage
const STORAGE_KEY = 'weeklyTasks';

// อาร์เรย์สำหรับเก็บรายการงานทั้งหมด
let tasks = []; 

// รับอ้างอิงถึงฟอร์มและส่วนตาราง
const taskForm = document.getElementById('taskForm');
const taskTableBody = document.querySelector('#taskTable tbody');

// รับอ้างอิงถึง Element สำหรับการคัดกรองและการจัดเรียง
const filterType = document.getElementById('filterType');
const filterStatus = document.getElementById('filterStatus');
const sortProperty = document.getElementById('sortProperty');
const sortOrder = document.getElementById('sortOrder');

// ตัวแปรสำหรับตัวเลือกสถานะและประเภท
const statusOptions = ["To Do", "Doing", "Feedback", "Edit", "Update", "Done"];
const typeOptions = ["Graphic", "Mobile App", "Salepage", "Website", "Logo", "Video"]; 

// เพิ่ม Event Listener สำหรับการเปลี่ยนแปลงในช่องกรองและจัดเรียง
filterType.addEventListener('change', renderTasks);
filterStatus.addEventListener('change', renderTasks);
sortProperty.addEventListener('change', renderTasks);
sortOrder.addEventListener('change', renderTasks);


// --- ฟังก์ชันการจัดการ Local Storage ---

function loadTasks() {
    const storedTasks = localStorage.getItem(STORAGE_KEY);
    if (storedTasks) {
        tasks = JSON.parse(storedTasks);
    }
    renderTasks();
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// --- ฟังก์ชันหลักของแอปพลิเคชัน ---

// ฟังก์ชันสำหรับเพิ่มงานใหม่
taskForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const newTask = {
        brand: document.getElementById('brand').value.trim(),
        type: document.getElementById('type').value,
        status: document.getElementById('status').value,
        detail: document.getElementById('detail').value.trim()
    };

    tasks.push(newTask);
    saveTasks(); 
    renderTasks();
    taskForm.reset();
});

// ฟังก์ชันสำหรับสร้าง HTML ของ Status Chip
function createStatusChip(status, index) {
    const className = 'status-' + status.replace(/\s/g, '-');
    
    let statusDropdown = `<select class="status-selector" data-task-index="${index}">`;
    statusOptions.forEach(option => {
        const selected = (option === status) ? 'selected' : '';
        statusDropdown += `<option value="${option}" ${selected}>${option}</option>`;
    });
    statusDropdown += `</select>`;

    return `<span class="status-chip ${className}">${status}</span> ${statusDropdown}`;
}

// ฟังก์ชันสำหรับสร้าง Input/Select Field สำหรับแก้ไขข้อมูล
function createEditableCell(text, property, index) {
    let inputHTML = '';
    
    // กำหนดชนิดของ Input ตามคุณสมบัติ
    if (property === 'brand' || property === 'detail') {
        const elementType = (property === 'detail') ? 'textarea' : 'input';
        const rows = (property === 'detail') ? 'rows="3"' : '';

        // ใช้ text.replace(/"/g, '&quot;') เพื่อป้องกันปัญหา quote ใน HTML attribute
        inputHTML = `<${elementType} ${rows} 
                     class="editable-input" 
                     data-index="${index}" 
                     data-property="${property}" 
                     value="${text.replace(/"/g, '&quot;')}" 
                     placeholder="${text}">${property === 'detail' ? text : ''}</${elementType}>`;
        
    } else if (property === 'type') {
        // สำหรับ Type ใช้ Select (Dropdown)
        inputHTML = `<select class="editable-select" data-index="${index}" data-property="${property}">`;
        typeOptions.forEach(option => {
            const selected = (option === text) ? 'selected' : '';
            inputHTML += `<option value="${option}" ${selected}>${option}</option>`;
        });
        inputHTML += `</select>`;
    }

    // สร้าง cell ที่สามารถคลิกเพื่อแก้ไข
    return `<span class="editable-text" 
                  data-index="${index}" 
                  data-property="${property}">${text}</span>
            <div class="edit-field" style="display:none;">${inputHTML}</div>`;
}

// ฟังก์ชันสำหรับจัดเรียงรายการงาน
function sortTasks(tasksArray, property, order) {
    tasksArray.sort((a, b) => {
        const valA = a[property].toUpperCase();
        const valB = b[property].toUpperCase();

        let comparison = 0;
        
        if (valA > valB) {
            comparison = 1;
        } else if (valA < valB) {
            comparison = -1;
        }

        return order === 'desc' ? comparison * -1 : comparison;
    });
    return tasksArray;
}

// ฟังก์ชันสำหรับแสดงรายการงานในตาราง (รวม Filter และ Sort)
function renderTasks() {
    // 1. รับค่าตัวกรองและจัดเรียงปัจจุบัน
    const currentTypeFilter = filterType.value;
    const currentStatusFilter = filterStatus.value;
    const currentSortProperty = sortProperty.value;
    const currentSortOrder = sortOrder.value;
    
    // 2. คัดกรองรายการงาน
    let processedTasks = tasks.filter(task => {
        const typeMatch = currentTypeFilter === '' || task.type === currentTypeFilter;
        const statusMatch = currentStatusFilter === '' || task.status === currentStatusFilter;
        return typeMatch && statusMatch;
    });
    
    // 3. จัดเรียงรายการงานที่ถูกคัดกรองแล้ว
    processedTasks = sortTasks(processedTasks, currentSortProperty, currentSortOrder);

    // 4. แสดงผลรายการที่ถูกประมวลผล
    taskTableBody.innerHTML = '';

    if (processedTasks.length === 0) {
        const row = taskTableBody.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 5;
        cell.textContent = "ไม่พบรายการงานที่ตรงกับตัวกรอง";
        cell.style.textAlign = 'center';
        cell.style.fontStyle = 'italic';
        
    } else {
        processedTasks.forEach(task => {
            // สำคัญ: หา index ดั้งเดิมของงานในอาร์เรย์ tasks เพื่อให้ฟังก์ชันแก้ไข/ลบทำงานถูกต้อง
            const originalIndex = tasks.findIndex(t => 
                t.brand === task.brand && t.type === task.type && t.detail === task.detail
            );
            
            const row = taskTableBody.insertRow();
            
            // Brand (ทำให้แก้ไขได้)
            const brandCell = row.insertCell();
            brandCell.innerHTML = createEditableCell(task.brand, 'brand', originalIndex);

            // Type (ทำให้แก้ไขได้)
            const typeCell = row.insertCell();
            typeCell.innerHTML = createEditableCell(task.type, 'type', originalIndex);

            // Status (Dropdown/Chip) - ใช้ originalIndex
            const statusCell = row.insertCell();
            statusCell.innerHTML = createStatusChip(task.status, originalIndex); 

            // Detail (ทำให้แก้ไขได้)
            const detailCell = row.insertCell();
            detailCell.innerHTML = createEditableCell(task.detail, 'detail', originalIndex);

            const actionCell = row.insertCell();
            const deleteButton = document.createElement('button');
            deleteButton.textContent = 'ลบ';
            deleteButton.classList.add('delete-btn');
            deleteButton.onclick = () => deleteTask(originalIndex); // ใช้ originalIndex
            actionCell.appendChild(deleteButton);
        });
    }

    // 5. เพิ่ม Event Listeners สำหรับการแก้ไข
    attachEditListeners();

    // Event Listener สำหรับการอัปเดตสถานะ (Status)
    document.querySelectorAll('.status-selector').forEach(selector => {
        selector.addEventListener('change', updateTaskStatus);
    });
}


// ฟังก์ชันสำหรับแนบ Event Listener สำหรับการแก้ไข
function attachEditListeners() {
    // 1. ทำให้ข้อความถูกคลิกได้
    document.querySelectorAll('.editable-text').forEach(span => {
        span.addEventListener('click', function() {
            this.style.display = 'none';
            this.nextElementSibling.style.display = 'block';

            const inputField = this.nextElementSibling.querySelector('input, select, textarea');
            if (inputField) inputField.focus();
        });
    });

    // 2. จัดการเมื่อมีการเปลี่ยนแปลงข้อมูลในช่อง Input/Select
    document.querySelectorAll('.editable-input, .editable-select').forEach(field => {
        field.addEventListener('blur', saveEditedData);
        if (field.tagName === 'SELECT') {
             field.addEventListener('change', saveEditedData);
        }
    });
}

// ฟังก์ชันสำหรับบันทึกข้อมูลที่แก้ไข
function saveEditedData(event) {
    const field = event.target;
    const index = parseInt(field.getAttribute('data-index'));
    const property = field.getAttribute('data-property');
    const newValue = field.value.trim();

    // ป้องกันการบันทึกถ้าค่าไม่เปลี่ยนแปลง
    if (tasks[index] && tasks[index][property] === newValue) {
        field.parentNode.style.display = 'none';
        field.parentNode.previousElementSibling.style.display = 'block';
        return;
    }

    if (tasks[index]) {
        tasks[index][property] = newValue;
        saveTasks();
        renderTasks();
        console.log(`Task ${index} property ${property} updated to: ${newValue}`);
    }
}

// ฟังก์ชันสำหรับอัปเดตสถานะงาน
function updateTaskStatus(event) {
    const selector = event.target;
    const index = parseInt(selector.getAttribute('data-task-index')); 
    const newStatus = selector.value;
    
    if (tasks[index]) {
        tasks[index].status = newStatus;
        saveTasks(); 
        renderTasks();
    }
}

// ฟังก์ชันสำหรับลบงาน
function deleteTask(index) {
    if (confirm(`คุณต้องการลบงานของแบรนด์ "${tasks[index].brand}" ใช่หรือไม่?`)) {
        tasks.splice(index, 1);
        saveTasks(); 
        renderTasks();
    }
}


// *** เริ่มต้นการทำงานของแอป: เรียกโหลดงานทันทีเมื่อหน้าเว็บโหลดเสร็จ ***
loadTasks();
