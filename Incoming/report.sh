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
  if [[ ! $date_str =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then
    return 1
  fi
  return 0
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
REPORT_FILE="${REPORTS_DIR}/moengage_${DATE_PARAM}.txt"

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

# --- AWK script for processing MoEngage logs ---
read -r -d '' AWK_SCRIPT <<'EOF_AWK'
BEGIN {
    # Configure sorting for final output
    PROCINFO["sorted_in"] = "@ind_str_asc"
    
    # Debug mode within AWK (set to 0 for production)
    debug = 0
    
    # Initialize counters
    total_records = 0
}

# Process each line in the log file
{
    total_records++
    
    # Only process lines that contain MoEngage payload data
    if (index($0, "Payload received from Moengage:") > 0) {
        
        # Extract "from" field
        if (match($0, /"from":"([^"]+)"/, from_match)) {
            from_number = from_match[1]
            from_counts[from_number]++
            if (debug) print "DEBUG: Found from number: " from_number > "/dev/stderr"
        }
        
        # Extract campaign ID from msg_id (first part before first underscore)
        if (match($0, /"msg_id":"([^_"]+)_/, msg_match)) {
            campaign_id = msg_match[1]
            campaign_counts[campaign_id]++
            if (debug) print "DEBUG: Found campaign ID: " campaign_id > "/dev/stderr"
        }
        
        # Extract template name
        if (match($0, /"name":"([^"]+)"/, template_match)) {
            template_name = template_match[1]
            template_counts[template_name]++
            if (debug) print "DEBUG: Found template: " template_name > "/dev/stderr"
        }
    }
}

END {
    print "=== MoEngage Incoming Log Analysis Report ==="
    print "Total log entries processed: " total_records
    print ""
    
    # --- WABA Number Statistics ---
    print "--- WABA NUMBER wise STATISTICS ---"
    from_total = 0
    from_unique = 0
    
    # Count totals
    for (num in from_counts) {
        from_total += from_counts[num]
        from_unique++
    }
    
    if (from_unique == 0) {
        print "No 'from' numbers found in the log file."
    } else {
        printf "%-20s | %s\n", "WABA Numbers", "Count"
        printf "%-20s-+-%s\n", "--------------------", "-------"
        
        # Sort and display from numbers
        for (num in from_counts) {
            printf "%-20s | %d\n", num, from_counts[num]
        }
        
        print ""
        printf "Total unique 'WABA' numbers: %d\n", from_unique
        printf "Total messages from all numbers: %d\n", from_total
    }
    
    print ""
    
    # --- Campaign ID Statistics ---
    print "--- CAMPAIGN ID wise STATISTICS ---"
    campaign_total = 0
    campaign_unique = 0
    
    # Count totals
    for (id in campaign_counts) {
        campaign_total += campaign_counts[id]
        campaign_unique++
    }
    
    if (campaign_unique == 0) {
        print "No campaign IDs found in the log file."
    } else {
        printf "%-30s | %s\n", "Campaign ID", "Count"
        printf "%-30s-+-%s\n", "------------------------------", "-------"
        
        # Sort and display campaign IDs
        for (id in campaign_counts) {
            printf "%-30s | %d\n", id, campaign_counts[id]
        }
        
        print ""
        printf "Total unique campaign IDs: %d\n", campaign_unique
        printf "Total messages from all campaigns: %d\n", campaign_total
    }
    
    print ""
    
    # --- Template Name Statistics ---
    print "--- TEMPLATE NAME wise STATISTICS ---"
    template_total = 0
    template_unique = 0
    
    # Count totals
    for (name in template_counts) {
        template_total += template_counts[name]
        template_unique++
    }
    
    if (template_unique == 0) {
        print "No template names found in the log file."
    } else {
        printf "%-50s | %s\n", "Template Name", "Count"
        printf "%-50s-+-%s\n", "--------------------------------------------------", "-------"
        
        # Sort and display template names
        for (name in template_counts) {
            printf "%-50s | %d\n", name, template_counts[name]
        }
        
        print ""
        printf "Total unique template names: %d\n", template_unique
        printf "Total messages from all templates: %d\n", template_total
    }
    
    print ""
    print "=== End of Report ==="
}
EOF_AWK

# --- Execute pipeline and save to report file ---
echo "Processing log file: $LOG_FILE"
echo "Generating MoEngage report: $REPORT_FILE"

# Add report header with date information
{
  echo "# MoEngage Log Analysis Report"
  echo "# Date: $DATE_PARAM"
  echo "# Generated: $(date '+%Y-%m-%d %H:%M:%S')"
  echo "# Log File: $LOG_FILE"
  echo ""

  # Execute the pipeline and capture output
  $DECOMPRESS_CMD "$LOG_FILE" | gawk "$AWK_SCRIPT"

  echo ""
  echo "# Report generation completed at: $(date '+%Y-%m-%d %H:%M:%S')"
} >"$REPORT_FILE"

echo "MoEngage report generated successfully: $REPORT_FILE"

# Display summary on console
echo ""
echo "=== QUICK SUMMARY ==="
echo "Report saved to: $REPORT_FILE"
echo "You can view the full report with: cat $REPORT_FILE"
echo "Or view specific sections with grep, for example:"
echo "  grep -A 10 'WABA NUMBER STATISTICS' $REPORT_FILE"
echo "  grep -A 10 'CAMPAIGN ID STATISTICS' $REPORT_FILE"
echo "  grep -A 10 'TEMPLATE NAME STATISTICS' $REPORT_FILE"
