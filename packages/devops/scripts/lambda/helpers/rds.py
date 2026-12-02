import asyncio
import functools

import boto3

resource_group_tagging_api = boto3.client("resourcegroupstaggingapi")
rds = boto3.client("rds")


def get_db_instance(db_id):
    instances_response = rds.describe_db_instances(DBInstanceIdentifier=db_id)

    if "DBInstances" not in instances_response or not instances_response["DBInstances"]:
        raise Exception("No instance found")

    if len(instances_response["DBInstances"]) > 1:
        raise Exception("Multiple instances found")

    return instances_response["DBInstances"][0]


def get_db_instance_parameter_group_name(db_id):
    """
    Returns parameter group name for an instance, or `None` if it can’t be resolved.
    """
    try:
        instance = get_db_instance(db_id)
    except Exception as err:
        print(
            f"Couldn’t describe DB instance {db_id} to determine its parameter group ({err!s}). Returning `None`."
        )
        return None

    groups = instance.get("DBParameterGroups")
    parameter_group_name = groups and groups[0].get("DBParameterGroupName")
    if not parameter_group_name:
        print(
            f"DB instance {db_id} doesn’t have a DBParameterGroupName. Returning `None`."
        )
        return None

    print(
        f"DB instance {db_id} is configured with parameter group {parameter_group_name}"
    )
    return parameter_group_name


def get_all_db_instances():
    instances_response = rds.describe_db_instances()
    return instances_response["DBInstances"]


def find_db_instances(filters):
    tagged_resources_response = resource_group_tagging_api.get_resources(
        TagFilters=filters, ResourceTypeFilters=["rds"]
    )

    if (
        "ResourceTagMappingList" not in tagged_resources_response
        or not tagged_resources_response["ResourceTagMappingList"]
    ):
        return []

    db_arns = map(
        lambda x: x["ResourceARN"], tagged_resources_response["ResourceTagMappingList"]
    )
    return list(map(lambda x: get_db_instance(x), db_arns))


def set_db_instance_master_password(db_id, password):
    rds.modify_db_instance(
        DBInstanceIdentifier=db_id, MasterUserPassword=password, ApplyImmediately=True
    )
    print(f"Requested master user password change for database instance {db_id}")


def rename_db_instance(db_id, new_db_id):
    rds.modify_db_instance(
        DBInstanceIdentifier=db_id,
        NewDBInstanceIdentifier=new_db_id,
        ApplyImmediately=True,
    )
    print(f"Requested database instance rename {db_id} → {new_db_id}")


def start_db_instance(db_id):
    rds.start_db_instance(DBInstanceIdentifier=db_id)
    print(f"Requested start of database instance {db_id}")


def stop_db_instance(db_id):
    rds.stop_db_instance(DBInstanceIdentifier=db_id)
    print(f"Requested stop of database instance {db_id}")


def get_latest_db_snapshot(source_db_id):
    snapshots_response = rds.describe_db_snapshots(DBInstanceIdentifier=source_db_id)

    if "DBSnapshots" not in snapshots_response or not snapshots_response["DBSnapshots"]:
        raise Exception("No snapshots found")

    latest_snapshot_id = sorted(
        snapshots_response["DBSnapshots"],
        key=lambda k: k["SnapshotCreateTime"],
        reverse=True,
    )[0]["DBSnapshotIdentifier"]
    print(f"Found snapshot {latest_snapshot_id}")
    return latest_snapshot_id


async def wait_for_db_instance(instance_id, to_be):
    print(f"Waiting for database instance {instance_id} to be {to_be}...")
    waiter = rds.get_waiter(f"db_instance_{to_be}")
    loop = asyncio.get_running_loop()
    await loop.run_in_executor(
        None, functools.partial(waiter.wait, DBInstanceIdentifier=instance_id)
    )
    print(f"Done waiting for database instance {instance_id} to be {to_be}")
