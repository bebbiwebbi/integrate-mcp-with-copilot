document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const searchInput = document.getElementById("activity-search");
  const categoryFilter = document.getElementById("category-filter");
  const upcomingFilter = document.getElementById("upcoming-filter");
  const catalogStatus = document.getElementById("catalog-status");
  const loadMoreButton = document.getElementById("load-more");
  let activities = {};
  let visibleCount = 6;

  function renderActivities() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;
    const today = new Date().toISOString().slice(0, 10);
    const filteredActivities = Object.entries(activities).filter(([name, details]) => {
      const searchableText = `${name} ${details.description} ${details.schedule}`.toLowerCase();
      return searchableText.includes(searchTerm) &&
        (selectedCategory === "all" || details.category === selectedCategory) &&
        (!upcomingFilter.checked || details.date >= today);
    });

    activitiesList.innerHTML = "";
    filteredActivities.slice(0, visibleCount).forEach(([name, details]) => {
      const activityCard = document.createElement("div");
      activityCard.className = "activity-card";
      const spotsLeft = details.max_participants - details.participants.length;
      const participantsHTML = details.participants.length > 0
        ? `<div class="participants-section">
            <h5>Participants:</h5>
            <ul class="participants-list">
              ${details.participants.map((email) =>
                `<li><span class="participant-email">${email}</span><button class="delete-btn" data-activity="${name}" data-email="${email}">Remove</button></li>`
              ).join("")}
            </ul>
          </div>`
        : `<p><em>No participants yet</em></p>`;

      activityCard.innerHTML = `
        <div class="activity-heading">
          <h4>${name}</h4>
          <span class="category-badge">${details.category}</span>
        </div>
        <p>${details.description}</p>
        <p><strong>Date:</strong> ${details.date}</p>
        <p><strong>Schedule:</strong> ${details.schedule}</p>
        <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        <div class="participants-container">${participantsHTML}</div>
      `;
      activitiesList.appendChild(activityCard);
    });

    document.querySelectorAll(".delete-btn").forEach((button) => {
      button.addEventListener("click", handleUnregister);
    });
    catalogStatus.textContent = `${filteredActivities.length} ${filteredActivities.length === 1 ? "activity" : "activities"} found`;
    loadMoreButton.classList.toggle("hidden", visibleCount >= filteredActivities.length);
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      activities = await response.json();
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';
      Object.keys(activities).forEach((name) => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
      renderActivities();
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");
    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/unregister?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();
      messageDiv.textContent = response.ok ? result.message : result.detail || "An error occurred";
      messageDiv.className = response.ok ? "success" : "error";
      messageDiv.classList.remove("hidden");
      if (response.ok) await fetchActivities();
      setTimeout(() => messageDiv.classList.add("hidden"), 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering:", error);
    }
  }

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.getElementById("email").value;
    const activity = activitySelect.value;
    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        { method: "POST" }
      );
      const result = await response.json();
      messageDiv.textContent = response.ok ? result.message : result.detail || "An error occurred";
      messageDiv.className = response.ok ? "success" : "error";
      messageDiv.classList.remove("hidden");
      if (response.ok) {
        signupForm.reset();
        await fetchActivities();
      }
      setTimeout(() => messageDiv.classList.add("hidden"), 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  [searchInput, categoryFilter, upcomingFilter].forEach((control) => {
    control.addEventListener("input", () => {
      visibleCount = 6;
      renderActivities();
    });
  });

  loadMoreButton.addEventListener("click", () => {
    visibleCount += 6;
    renderActivities();
  });

  fetchActivities();
});
