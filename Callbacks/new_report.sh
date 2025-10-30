#!/bin/bash

# --- Configuration ---
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPORTS_DIR="${SCRIPT_DIR}/reports"
DEBUG=false

# --- Functions ---
# Function to get yesterday's date in YYYY-MM-DD format
get_yesterday_date() {
  date -d "yesterday" '+%Y-%m-%d'
}

# Function to validate date format (YYYY-MM-DD)
validate_date() {
  local date_str=$1
  if [[ $date_str =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then
    return 0
  fi
  return 1
}

# Function to check if a directory exists, create it if it doesn't
ensure_directory_exists() {
  local dir=$1
  if [ ! -d "$dir" ]; then
    mkdir -p "$dir"
    echo "Created directory: $dir"
  fi
}

# --- Parse arguments ---
DATE_PARAM=""
if [ $# -eq 0 ]; then
  # No arguments provided, use yesterday's date
  DATE_PARAM=$(get_yesterday_date)
  echo "No date provided, using yesterday's date: $DATE_PARAM"
elif [ $# -eq 1 ]; then
  # One argument provided, validate it as a date
  if validate_date "$1"; then
    DATE_PARAM="$1"
    echo "Using provided date: $DATE_PARAM"
  else
    echo "Error: Invalid date format. Please use YYYY-MM-DD format." >&2
    exit 1
  fi
else
  echo "Usage: $0 [YYYY-MM-DD]" >&2
  exit 1
fi

# --- Setup paths ---
LOG_FILE="${SCRIPT_DIR}/${DATE_PARAM}.gz"
REPORT_FILE="${REPORTS_DIR}/${DATE_PARAM}.txt"

# Ensure reports directory exists
ensure_directory_exists "$REPORTS_DIR"

# --- Check for required tools ---
DECOMPRESS_CMD=""
if command -v pigz &>/dev/null; then
  DECOMPRESS_CMD="pigz -dc"
  [[ "$DEBUG" = true ]] && echo "DEBUG: Using pigz for parallel decompression." >&2
elif command -v zcat &>/dev/null; then
  DECOMPRESS_CMD="zcat"
  [[ "$DEBUG" = true ]] && echo "DEBUG: pigz not found, falling back to zcat." >&2
else
  echo "Error: Neither pigz nor zcat found. Cannot decompress log file." >&2
  exit 1
fi

# Check for gawk availability
if ! command -v gawk &>/dev/null; then
  echo "Error: gawk not found. This script requires gawk for processing." >&2
  exit 1
fi

# Check log file existence
if [ ! -f "$LOG_FILE" ]; then
  echo "Error: Log file not found at $LOG_FILE" >&2
  exit 1
fi

[[ "$DEBUG" = true ]] && echo "DEBUG: Starting pipeline for $LOG_FILE..." >&2

# --- AWK script for processing ---
read -r -d '' AWK_SCRIPT <<'EOF_AWK'
BEGIN {
    # Configure sorting for final output
    PROCINFO["sorted_in"] = "@ind_str_asc"
    
    # Debug mode within AWK (set to 0 for production)
    debug = 0
}

# Filter and extract in a single pass
{
    mobile_num = ""
    campaign_id = ""
    status = ""
    msg_id = ""
    
    # Only process lines containing our patterns of interest
    if (index($0, "moengage_send_callback") > 0 || index($0, "\"msg_id\":\"") > 0) {
        
        # Extract mobile number - Try multiple patterns
        if (match($0, /info: ([0-9]+):moengage_send_callback/, nums)) {
            mobile_num = nums[1]
            if (debug) print "DEBUG: Found mobile via pattern 1: " mobile_num > "/dev/stderr"
        } else if (match($0, /"mobile":"([^"]+)"/, nums)) {
            mobile_num = nums[1]
            if (debug) print "DEBUG: Found mobile via pattern 2: " mobile_num > "/dev/stderr"
        } else if (match($0, /"to":"([0-9]+)"/, nums)) {
            mobile_num = nums[1]
            if (debug) print "DEBUG: Found mobile via pattern 3: " mobile_num > "/dev/stderr"
        }
        
        # Extract full msg_id (not just campaign part)
        if (match($0, /"msg_id":"([^"]+)"/, ids)) {
            msg_id = ids[1]
            # Extract Campaign ID from msg_id (part before first underscore)
            if (match(msg_id, /^([^_]+)_/, camp_ids)) {
                campaign_id = camp_ids[1]
            }
            if (debug) print "DEBUG: Found msg_id: " msg_id " campaign: " campaign_id > "/dev/stderr"
        }
        
        # Extract Status value
        if (match($0, /"status":"([^"]*)"/, statuses)) {
            status = statuses[1]
            if (debug) print "DEBUG: Found status: " status > "/dev/stderr"
        }
        
        # Store unique msg_ids for mobile numbers and statuses
        if (mobile_num != "" && status != "" && msg_id != "") {
            # Use msg_id as unique identifier for counting
            mobile_msg_ids[mobile_num, status, msg_id] = 1
            mobile_statuses[status] = 1
            if (debug) print "DEBUG: Stored mobile msg_id: " mobile_num " " status " " msg_id > "/dev/stderr"
        }
        
        # Store unique msg_ids for campaign IDs and statuses
        if (campaign_id != "" && status != "" && msg_id != "") {
            campaign_msg_ids[campaign_id, status, msg_id] = 1
            campaign_statuses[status] = 1
            if (debug) print "DEBUG: Stored campaign msg_id: " campaign_id " " status " " msg_id > "/dev/stderr"
        }
    }
}

END {
    # Count unique msg_ids for mobile numbers
    for (key in mobile_msg_ids) {
        split(key, parts, SUBSEP)
        mobile_num = parts[1]
        status = parts[2]
        mobile_counts[mobile_num, status]++
        mobile_totals[mobile_num]++
    }
    
    # Count unique msg_ids for campaigns
    for (key in campaign_msg_ids) {
        split(key, parts, SUBSEP)
        campaign_id = parts[1]
        status = parts[2]
        campaign_counts[campaign_id, status]++
        campaign_totals[campaign_id]++
    }
    
    # --- Mobile Number Statistics ---
    print "--- Mobile Number Statistics (Unique by msg_id) ---"
    
    # Check if we have any mobile data at all
    mobile_count = 0
    for (num in mobile_totals) {
        mobile_count++
    }
    
    if (mobile_count == 0) {
        print "No mobile number statistics found in the log file."
        print ""  # Empty line for spacing
    } else {
        # Collect unique statuses into an ordered array
        delete num_status_list
        num_status_count = 0
        for (stat in mobile_statuses) {
            num_status_list[num_status_count++] = stat
        }
        
        # Calculate widths for proper alignment
        num_header_id = "Mobile Number"
        header_total = "Total"
        num_col_widths[0] = length(num_header_id)
        
        # Calculate identifier column width
        for (num_key in mobile_totals) {
            if (length(num_key) > num_col_widths[0]) {
                num_col_widths[0] = length(num_key)
            }
        }
        
        # Calculate status column widths
        for (i=0; i<num_status_count; i++) {
            stat = num_status_list[i]
            max_count_len = length(stat)
            for (num_key in mobile_totals) {
                count_len = length(mobile_counts[num_key, stat] + 0)
                if (count_len > max_count_len) {
                    max_count_len = count_len
                }
            }
            num_col_widths[i+1] = max_count_len
        }
        
        # Calculate total column width
        total_col_idx = num_status_count + 1
        num_col_widths[total_col_idx] = length(header_total)
        for (num_key in mobile_totals) {
            total_len = length(mobile_totals[num_key] + 0)
            if (total_len > num_col_widths[total_col_idx]) {
                num_col_widths[total_col_idx] = total_len
            }
        }
        
        # Print mobile report header
        printf "%-*s", num_col_widths[0], num_header_id
        for (i=0; i<num_status_count; i++) {
            printf " | %*s", num_col_widths[i+1], num_status_list[i]
        }
        printf " | %*s\n", num_col_widths[total_col_idx], header_total
        
        # Print mobile data rows
        for (num in mobile_totals) {
            printf "%-*s", num_col_widths[0], num
            for (i=0; i<num_status_count; i++) {
                stat = num_status_list[i]
                count = mobile_counts[num, stat] + 0
                printf " | %*d", num_col_widths[i+1], count
            }
            printf " | %*d\n", num_col_widths[total_col_idx], mobile_totals[num]
        }
    }
    
    # --- Campaign ID Statistics ---
    print "\n--- Campaign ID Statistics (Unique by msg_id) ---"
    
    # Check if we have any campaign data
    campaign_count = 0
    for (id in campaign_totals) {
        campaign_count++
    }
    
    if (campaign_count == 0) {
        print "No campaign statistics found in the log file."
    } else {
        # Collect unique campaign statuses
        delete camp_status_list
        camp_status_count = 0
        for (stat in campaign_statuses) {
            camp_status_list[camp_status_count++] = stat
        }
        
        # Calculate widths for campaign report
        camp_header_id = "Campaign ID"
        camp_col_widths[0] = length(camp_header_id)
        
        # Calculate campaign ID column width
        for (id in campaign_totals) {
            if (length(id) > camp_col_widths[0]) {
                camp_col_widths[0] = length(id)
            }
        }
        
        # Calculate status column widths
        for (i=0; i<camp_status_count; i++) {
            stat = camp_status_list[i]
            max_count_len = length(stat)
            for (id in campaign_totals) {
                count_len = length(campaign_counts[id, stat] + 0)
                if (count_len > max_count_len) {
                    max_count_len = count_len
                }
            }
            camp_col_widths[i+1] = max_count_len
        }
        
        # Calculate total column width
        total_col_idx = camp_status_count + 1
        camp_col_widths[total_col_idx] = length(header_total)
        for (id in campaign_totals) {
            total_len = length(campaign_totals[id] + 0)
            if (total_len > camp_col_widths[total_col_idx]) {
                camp_col_widths[total_col_idx] = total_len
            }
        }
        
        # Print campaign report header
        printf "%-*s", camp_col_widths[0], camp_header_id
        for (i=0; i<camp_status_count; i++) {
            printf " | %*s", camp_col_widths[i+1], camp_status_list[i]
        }
        printf " | %*s\n", camp_col_widths[total_col_idx], header_total
        
        # Print campaign data rows
        for (id in campaign_totals) {
            printf "%-*s", camp_col_widths[0], id
            for (i=0; i<camp_status_count; i++) {
                stat = camp_status_list[i]
                count = campaign_counts[id, stat] + 0
                printf " | %*d", camp_col_widths[i+1], count
            }
            printf " | %*d\n", camp_col_widths[total_col_idx], campaign_totals[id]
        }
    }
}
EOF_AWK

# --- Execute optimized pipeline and save to report file ---
echo "Processing log file: $LOG_FILE"
echo "Generating report: $REPORT_FILE"

# Add report header with date information
{
  echo "# Log Statistics Report"
  echo "# Date: $DATE_PARAM"
  echo "# Generated: $(date '+%Y-%m-%d %H:%M:%S')"
  echo "# Log File: $LOG_FILE"
  echo "# Note: Counts represent unique msg_id occurrences for each status"
  echo ""

  # Execute the pipeline and capture output
  $DECOMPRESS_CMD "$LOG_FILE" | gawk "$AWK_SCRIPT"

  echo ""
  echo "# End of Report"
} >"$REPORT_FILE"

echo "Report generated successfully: $REPORT_FILE"
